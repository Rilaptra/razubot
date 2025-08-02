import { Client, Collection, GatewayIntentBits, Partials } from "discord.js";
import * as dotenv from "dotenv";
import "./rpc";
import {
  ButtonComponent,
  CustomClient,
  DMCommand,
  MessageCommand,
  SelectMenuComponent,
  SlashCommand,
  TriggerCommand,
} from "./utils/types";
import { loadCommands } from "./functions/loadCommands";
import { loadComponents } from "./functions/loadComponents";
import { loadEvents } from "./functions/loadEvents";
import { setupRest } from "./functions/setupRest";
import { connectMongoDB } from "./functions/connectMongoDB";
import { startApiServer } from "./functions/startApiServer";
import { loadContextCommands } from "./functions/loadContextCommands";
import { loggerBot } from "./utils/Utils";

dotenv.config();

const client: CustomClient = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.DirectMessageReactions,
  ],
  partials: [Partials.Channel],
}) as CustomClient;

client.slashCommands = new Collection();
client.contextCommands = new Collection();
client.commands = new Collection();
client.triggers = new Collection();
client.dmCommands = new Collection();
client.buttonComponents = new Collection();
client.selectMenuComponents = new Collection();
client.timer = new Collection();

// Load events
loadEvents(client);

const isDevelopment = __dirname.includes("src");
const src = isDevelopment ? "src" : "dist";
// Load slash commands
const slashCommandsPath = `./${src}/commands/slash`;
loadCommands<SlashCommand>(slashCommandsPath, client.slashCommands, "member");

// Load context commands
const contextCommandsPath = `./${src}/commands/context`;
loadContextCommands(contextCommandsPath, client.contextCommands);

// Load message commands
const messageCommandsPath = `./${src}/commands/message`;
loadCommands<MessageCommand>(messageCommandsPath, client.commands, "member");

// Load trigger commands
const triggerCommandsPath = `./${src}/commands/trigger`;
loadCommands<TriggerCommand>(triggerCommandsPath, client.triggers);

// Load dm commands
const dmCommandsPath = `./${src}/commands/dm`;
loadCommands<DMCommand>(dmCommandsPath, client.dmCommands);

// Load components
const componentsPath = `./${src}/components`;
loadComponents<ButtonComponent>(
  componentsPath,
  client.buttonComponents,
  "buttons"
);
loadComponents<SelectMenuComponent>(
  componentsPath,
  client.selectMenuComponents,
  "selectMenus"
);

setupRest(
  client,
  process.env.DISCORD_TOKEN!,
  process.env.CLIENT_ID!,
  process.env.GUILD_ID!
);
connectMongoDB(process.env.MONGODB_URI!);
startApiServer(client, process.env.API_PORT || 3000);

// Login to Discord
client
  .login(process.env.DISCORD_TOKEN)
  .then(() => loggerBot("Bot starting up...", false))
  .catch((error) => console.error(`Login error: ${error}`));
