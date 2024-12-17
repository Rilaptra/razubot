import { GuildTextBasedChannel, Interaction } from "discord.js";
import { colorANSI, loggerBot, replyEmbed, toColorANSI } from "../utils/Utils";
import {
  ContextMessageCommand,
  ContextUserCommand,
  CustomClient,
  SlashCommand,
} from "../utils/types";
import { config } from "../config";

export default (client: CustomClient): void => {
  client.on("interactionCreate", async (interaction: Interaction) => {
    // Slash Commands
    if (interaction.isChatInputCommand()) {
      const command = client.slashCommands.get(interaction.commandName);

      if (!command) return;

      try {
        await command.execute(interaction, client);
      } catch (error) {
        loggerBot(`Error executing slash command: ${error}`, true);

        if (interaction.replied || interaction.deferred) {
          await replyEmbed(interaction, {
            title: "Error",
            description: "There was an error executing this command!",
            type: "error",
            followUp: true,
          });
        } else {
          await replyEmbed(interaction, {
            title: "Error",
            description: "There was an error executing this command!",
            type: "error",
          });
        }
      }
    }
    // Autocomplete
    else if (interaction.isAutocomplete()) {
      const command = client.slashCommands.get(interaction.commandName);

      if (!command) return;
      if (!command.autocomplete) {
        loggerBot(
          `Autocomplete command not found: ${interaction.commandName}`,
          true
        );
        return replyEmbed(interaction, {
          title: "Error",
          description: "Autocomplete command not found!",
          type: "error",
          onlySend: true,
        });
      }

      try {
        const start = process.hrtime.bigint();
        await command.autocomplete(interaction, client);
        const end = process.hrtime.bigint();
        const timeNeeded = (end - start) / BigInt(1000000);
        loggerBot(
          `Executed autocomplete command: ${toColorANSI(
            colorANSI.FG_BRIGHT_YELLOW
          )}${command.data.name}${toColorANSI(
            colorANSI.FG_BRIGHT_WHITE
          )} in ${timeNeeded}ms`,
          false,
          colorANSI.FG_BRIGHT_WHITE
        );
      } catch (error) {
        loggerBot(`Error executing autocomplete command: ${error}`, true);
        await replyEmbed(interaction, {
          title: "Error",
          description: "There was an error executing this command!",
          type: "error",
          onlySend: true,
        });
      }
    }

    // Context Menu Commands
    else if (interaction.isContextMenuCommand()) {
      try {
        if (interaction.isUserContextMenuCommand()) {
          const command = client.contextCommands
            .filter((cmd) => cmd.category === "user")
            .find(
              (cmd) => cmd.data.name === interaction.commandName
            ) as ContextUserCommand;
          if (!command)
            return loggerBot(
              `Context menu command not found: ${interaction.commandName}`,
              true
            );
          command.execute(interaction, client);
        } else if (interaction.isMessageContextMenuCommand()) {
          const command = client.contextCommands
            .filter((cmd) => cmd.category === "message")
            .find(
              (cmd) => cmd.data.name === interaction.commandName
            ) as ContextMessageCommand;
          if (!command)
            return loggerBot(
              `Context menu command not found: ${interaction.commandName}`,
              true
            );
          command.execute(interaction, client);
        }
      } catch (error) {
        loggerBot(`Error executing context menu command: ${error}`, true);
        return (interaction.channel as GuildTextBasedChannel).send({
          embeds: [
            {
              title: "Error",
              description:
                "There was an error executing this context menu command!",
              color: 0xff0000,
              thumbnail: {
                url: config.media.images.error,
              },
              timestamp: new Date().toISOString(),
            },
          ],
        });
      }
    }

    // Button Interactions
    else if (interaction.isButton()) {
      const button = client.buttonComponents.get(
        interaction.customId.includes(":")
          ? interaction.customId.split(":")[0]
          : interaction.customId
      );

      if (!button)
        return loggerBot(`Button not found: ${interaction.customId}`, true);
      try {
        await button.execute(interaction, client);
      } catch (error) {
        loggerBot(`Error executing button: ${error}`, true);
        replyEmbed(interaction, {
          title: "Error",
          description: "There was an error executing this button!",
          type: "error",
        });
      }
    }

    // Select Menu Interaction
    else if (interaction.isStringSelectMenu()) {
      const selectMenu = client.selectMenuComponents.get(
        interaction.customId.includes(":")
          ? interaction.customId.split(":")[0]
          : interaction.customId
      );
      if (!selectMenu)
        return loggerBot(
          `Select menu not found: ${interaction.customId}`,
          true
        );
      try {
        await selectMenu.execute(interaction, client);
      } catch (error) {
        loggerBot(`Error executing select menu: ${error}`, true);
        replyEmbed(interaction, {
          title: "Error",
          description: "There was an error executing this select menu!",
          type: "error",
        });
      }
    }
  });
};
