import {
  Client,
  Collection,
  GatewayIntentBits,
  Options,
  Partials,
} from "discord.js";
import { resolve } from "node:path";
import { closeDatabase } from "./database/db";
import { loadCommands } from "./functions/loadCommands";
import { loadComponents } from "./functions/loadComponents";
import { loadContextCommands } from "./functions/loadContextCommands";
import { loadEvents } from "./functions/loadEvents";
import { setupRest } from "./functions/setupRest";
import { startApiServer } from "./functions/startApiServer";
import { startRpc } from "./rpc";
import { clearGeminiCache } from "./services/gemini";
import { DaemonScheduler } from "./services/scheduler";
import type {
  ButtonComponent,
  CustomClient,
  DMCommand,
  MessageCommand,
  SelectMenuComponent,
  SlashCommand,
  TriggerCommand,
} from "./utils/types";
import { ansi, loggerBot } from "./utils/Utils";

const token = Bun.env.DISCORD_TOKEN;
const clientId = Bun.env.CLIENT_ID;
if (!token || !clientId) {
  loggerBot(
    "Missing required DISCORD_TOKEN or CLIENT_ID in environment.",
    true,
  );
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages,
  ],
  partials: [Partials.Channel],
  makeCache: Options.cacheWithLimits({
    ...Options.DefaultMakeCacheSettings,
    MessageManager: 25,
    ReactionManager: 0,
    ReactionUserManager: 0,
    PresenceManager: 0,
    VoiceStateManager: 0,
    StageInstanceManager: 0,
    GuildScheduledEventManager: 0,
    GuildStickerManager: 10,
    GuildBanManager: 0,
    GuildInviteManager: 0,
    AutoModerationRuleManager: 0,
    ThreadManager: 10,
    ThreadMemberManager: 0,
  }),
  sweepers: {
    ...Options.DefaultSweeperSettings,
    messages: { interval: 300, lifetime: 600 },
    users: {
      interval: 1800,
      filter: () => (user) => user.id !== client.user?.id,
    },
    threads: { interval: 1800, lifetime: 3600 },
  },
}) as CustomClient;

client.slashCommands = new Collection();
client.contextCommands = new Collection();
client.commands = new Collection();
client.triggers = new Collection();
client.dmCommands = new Collection();
client.buttonComponents = new Collection();
client.selectMenuComponents = new Collection();
client.scheduler = new DaemonScheduler(client);

const baseDir = import.meta.dir;

await Promise.all([
  loadEvents(client),
  loadCommands<SlashCommand>(
    resolve(baseDir, "commands/slash"),
    client.slashCommands,
    "member",
  ),
  loadContextCommands(
    resolve(baseDir, "commands/context"),
    client.contextCommands,
  ),
  loadCommands<MessageCommand>(
    resolve(baseDir, "commands/message"),
    client.commands,
    "member",
  ),
  loadCommands<TriggerCommand>(
    resolve(baseDir, "commands/trigger"),
    client.triggers,
  ),
  loadCommands<DMCommand>(resolve(baseDir, "commands/dm"), client.dmCommands),
  loadComponents<ButtonComponent>(
    resolve(baseDir, "components"),
    client.buttonComponents,
    "buttons",
  ),
  loadComponents<SelectMenuComponent>(
    resolve(baseDir, "components"),
    client.selectMenuComponents,
    "selectMenus",
  ),
]);

client.stopRpc = startRpc();
client.apiServer = startApiServer(client, Bun.env.API_PORT || 3000);
await setupRest(client, token, clientId, Bun.env.GUILD_ID);

// React to OS memory pressure signals (Bun v1.4+) by shedding non-essential caches
(process as NodeJS.EventEmitter).on("memoryPressure", (level: unknown) => {
  clearGeminiCache();
  const cutoff = Date.now() - 60_000;
  client.sweepers.sweepMessages(
    (msg) => (msg.editedTimestamp ?? msg.createdTimestamp) < cutoff,
  );
  client.sweepers.sweepUsers((user) => user.id !== client.user?.id);
  client.apiServer?.closeIdleConnections?.();
  Bun.gc(false);
  loggerBot(
    `Handled OS memory pressure (${String(level)}); RSS=${Math.round(process.memoryUsage.rss() / 1024 / 1024)}MB`,
  );
});

let shuttingDown = false;
async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  loggerBot(`Received ${signal}, shutting down cleanly...`);

  client.scheduler.stop();
  if (client.statsInterval) clearInterval(client.statsInterval);
  client.stopRpc?.();
  client.apiServer?.stop(true);
  await client.destroy();
  closeDatabase();
  process.exit(0);
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));

try {
  await client.login(token);
  loggerBot(
    `${ansi.cyan}Bot booted on Bun v${Bun.version} (RSS ${Math.round(process.memoryUsage.rss() / 1024 / 1024)}MB)${ansi.reset}`,
  );
} catch (error) {
  loggerBot(`Login error: ${error}`, true);
  closeDatabase();
  process.exit(1);
}
