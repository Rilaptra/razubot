import {
  ButtonComponentData,
  Client,
  Collection,
  GatewayIntentBits,
  REST,
  Routes,
} from "discord.js";
import mongoose from "mongoose";
import * as dotenv from "dotenv";
import * as path from "path";
import * as fs from "fs";
import {
  ButtonComponent,
  ContextMessageCommand,
  ContextUserCommand,
  CustomClient,
  MessageCommand,
  SelectMenuComponent,
  SlashCommand,
  TriggerCommand,
} from "./utils/types";
import { colorANSI, loggerBot } from "./utils/Utils";

dotenv.config();

const client: CustomClient = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
  ],
}) as CustomClient;

client.slashCommands = new Collection();
client.contextCommands = new Collection();
client.commands = new Collection();
client.triggers = new Collection();
client.dmCommands = new Collection();
client.buttonComponents = new Collection();
client.selectMenuComponents = new Collection();

// Load events
const eventsPath = path.join(__dirname, "events");
const eventFiles = fs
  .readdirSync(eventsPath)
  .filter((file) => file.endsWith(".ts"));

for (const file of eventFiles) {
  const event = require(`./events/${file}`).default;
  event(client);
}

// Load slash commands
const slashCommandsPath = path.join(__dirname, "commands", "slash");
const slashCommandFolders = fs.readdirSync(slashCommandsPath);
for (const folder of slashCommandFolders) {
  const commandFiles = fs
    .readdirSync(`${slashCommandsPath}/${folder}`)
    .filter((file) => file.endsWith(".ts"));
  for (const file of commandFiles) {
    const command =
      require(`./commands/slash/${folder}/${file}`) as SlashCommand;
    command.category = folder == "admin" ? "admin" : "member";
    client.slashCommands.set(command.data.name, command);
  }
}

// Load context commands
const contextCommandsPath = path.join(__dirname, "commands", "context");
const contextCommandCategory = fs.readdirSync(contextCommandsPath);
for (const category of contextCommandCategory) {
  const commandFolders = fs.readdirSync(`${contextCommandsPath}/${category}`);
  for (const folder of commandFolders) {
    const commandFiles = fs.readdirSync(
      `${contextCommandsPath}/${category}/${folder}`
    );
    for (const file of commandFiles) {
      const command =
        require(`./commands/context/${category}/${folder}/${file}`) as
          | ContextMessageCommand
          | ContextUserCommand;

      command.category = category == "message" ? "message" : "user";
      command.isAdmin = folder == "admin" ? true : false;
      client.contextCommands.set(command.data.name, command);
    }
  }
}

const rest = new REST({ version: "9" }).setToken(process.env.DISCORD_TOKEN!);
loggerBot("Started refreshing application (/) commands.");
rest
  .put(
    Routes.applicationGuildCommands(
      process.env.CLIENT_ID!,
      process.env.GUILD_ID!
    ),
    {
      body: [
        ...client.slashCommands.map((command) => command.data.toJSON()),
        ...client.contextCommands.map((command) => command.data.toJSON()),
      ],
    }
  )
  .then(() => loggerBot("Successfully registered application commands."))
  .catch((err) =>
    loggerBot(`Error registering application commands: ${err}`, true)
  );

// Load message commands
const messageCommandsPath = path.join(__dirname, "commands", "message");
const messageCommandFolders = fs.readdirSync(messageCommandsPath);
for (const folder of messageCommandFolders) {
  const commandFiles = fs.readdirSync(`${messageCommandsPath}/${folder}`);
  for (const file of commandFiles) {
    const command =
      require(`./commands/message/${folder}/${file}`) as MessageCommand;
    command.category = folder == "admin" ? "admin" : "member";
    command.requiredPermissions =
      folder == "admin" ? "Administrator" : undefined;
    client.commands.set(command.name, command);
  }
}

// Load trigger commands
const triggerCommandsPath = path.join(__dirname, "commands", "trigger");
const triggerCommandFolders = fs.readdirSync(triggerCommandsPath);
for (const folder of triggerCommandFolders) {
  const commandFiles = fs.readdirSync(`${triggerCommandsPath}/${folder}`);
  for (const file of commandFiles) {
    const command =
      require(`./commands/trigger/${folder}/${file}`) as TriggerCommand;
    client.triggers.set(command.name, command);
  }
}

// Load dm commands
const dmCommandsPath = path.join(__dirname, "commands", "dm");
const dmCommandFolders = fs.readdirSync(dmCommandsPath);
for (const folder of dmCommandFolders) {
  const commandFiles = fs.readdirSync(`${dmCommandsPath}/${folder}`);
  for (const file of commandFiles) {
    const command =
      require(`./commands/dm/${folder}/${file}`) as MessageCommand;
    client.dmCommands.set(command.name, command);
  }
}

// Load components
const componentsPath = path.join(__dirname, "components");
const componentFolders = fs.readdirSync(componentsPath);
for (const folder of componentFolders) {
  const componentFiles = fs
    .readdirSync(`${componentsPath}/${folder}`)
    .filter((file) => file.endsWith(".ts"));

  for (const file of componentFiles) {
    switch (folder) {
      case "buttons":
        const button =
          require(`./components/${folder}/${file}`) as ButtonComponent;
        client.buttonComponents.set(button.customId, button);
        break;

      case "selectMenus":
        const selectMenu =
          require(`./components/${folder}/${file}`) as SelectMenuComponent;
        client.selectMenuComponents.set(selectMenu.customId, selectMenu);
        break;

      default:
        break;
    }
  }
}

// Connect to MongoDB
mongoose
  .connect(process.env.MONGODB_URI!, { dbName: "discordbot" })
  .then(() => {
    const db = mongoose.connection;
    db.collection("reminders");
    loggerBot("Connected to MongoDB");
  })
  .catch((error) => loggerBot(`MongoDB connection error: ${error}`, true));

// Start API server
import * as express from "express";
const app = express();
const port = process.env.API_PORT || 3000;
app.get("/", (req, res) => {
  res.send("API server is running!");
});
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header(
    "Access-Control-Allow-Headers",
    "Origin, X-Requested-With, Content-Type, Accept, Authorization"
  );
  next();
});
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/api", (req, res, next) => {
  req.client = client;
  next();
});
fs.readdirSync(path.join(__dirname, "api")).forEach((route) => {
  app.use(`/api/${route}`, require(`./api/${route}/${route}.ts`).default);
});
app.listen(port, () => {
  loggerBot(
    `API server is running on port ${port}`,
    false,
    colorANSI.FG_BRIGHT_CYAN
  );
});

// Login to Discord
client
  .login(process.env.DISCORD_TOKEN)
  .then(() => loggerBot("Bot is starting up..."))
  .catch((error) => loggerBot(`Login error: ${error}`, true));
