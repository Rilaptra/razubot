import { ActivityType, Events } from "discord.js";

import { config } from "../config";
import { serverStatistic } from "../functions/serverStatistic";
import type { CustomClient } from "../utils/types";
import { ansi, loggerBot } from "../utils/Utils";

export default (client: CustomClient): void => {
  client.once(Events.ClientReady, async (readyClient) => {
    loggerBot(`${ansi.cyan}Logged in as ${readyClient.user.tag}!${ansi.reset}`);

    readyClient.user.setPresence({
      status: "online",
      activities: [
        {
          name: `command ${config.prefix}help for help`,
          type: ActivityType.Playing,
          state: "EshMarket Bot",
        },
      ],
    });

    client.scheduler.start();

    const guildId = Bun.env.GUILD_ID;
    if (!guildId || Bun.env.ENABLE_STATS === "false") return;

    const guild = await client.guilds.fetch(guildId).catch(() => null);
    if (!guild) {
      loggerBot(`Stats guild ${guildId} not found, skipping stats loop.`, true);
      return;
    }

    // Fetch guild members once on startup; gateway events keep cache updated
    await guild.members.fetch().catch(() => {});

    const runStats = async () => {
      try {
        await serverStatistic(guild);
      } catch (error) {
        loggerBot(`Error updating server statistics: ${error}`, true);
      }
    };

    await runStats();
    client.statsInterval = setInterval(() => {
      void runStats();
    }, config.stats.intervalMs);
    loggerBot("Server statistics monitor active.");
  });
};
