import { REST, Routes } from "discord.js";
import { loggerBot } from "../utils/Utils";
import { CustomClient } from "../utils/types";

export function setupRest(client: CustomClient, token: string, clientId: string, guildId: string) {
  const rest = new REST({ version: "9" }).setToken(token);
  loggerBot("Started refreshing application (/) commands.");
  rest
    .put(
      Routes.applicationGuildCommands(
        clientId,
        guildId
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
}
