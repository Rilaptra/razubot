import { REST, Routes } from "discord.js";
import { loggerBot } from "../utils/Utils";
import { CustomClient } from "../utils/types";

export function setupRest(
  client: CustomClient,
  token: string,
  clientId: string,
  guildId: string
) {
  const rest = new REST({ version: "10" }).setToken(token);
  loggerBot("Started refreshing application (/) commands.");

  try {
    const existingCommands = rest.get(
      Routes.applicationCommands(clientId)
    ) as Promise<any[]>; // More accurate type assertion
    const entryPointCommands = existingCommands.then(
      (
        commands // Use .then to handle the promise result
      ) => commands.filter((cmd) => cmd.name === "launch")
    );

    loggerBot("Registering new commands...");
    const commandsToRegisterPromise = Promise.all([
      Promise.resolve(
        Array.from(client.slashCommands.values()).map((command) =>
          command.data.toJSON()
        )
      ),
      Promise.resolve(
        Array.from(client.contextCommands.values()).map((command) =>
          command.data.toJSON()
        )
      ),
      entryPointCommands, // Include the promise for entryPointCommands
    ]).then(([slashCommands, contextCommands, entryPoint]) => [
      ...slashCommands,
      ...contextCommands,
      ...entryPoint,
    ]);
    // Now we use a .then() to handle the promise
    commandsToRegisterPromise
      .then((commandsToRegister) => {
        rest
          .put(Routes.applicationCommands(clientId), {
            body: commandsToRegister,
          })
          .catch((err) => {
            // and handle any errors from rest.put
            loggerBot(`Error in rest.put: ${err}`, true);
          });
      })
      .catch((err) => {
        loggerBot(`Error processing commands: ${err}`, true);
      });

    loggerBot("Successfully initiated command registration (asynchronous)."); // More accurate message.
  } catch (error) {
    loggerBot(`Error refreshing application commands: ${error}`, true);
  }
}
