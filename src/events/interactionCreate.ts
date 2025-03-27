import {
  ChatInputCommandInteraction,
  ContextMenuCommandInteraction,
  GuildTextBasedChannel,
  Interaction,
  MessageComponentInteraction,
} from "discord.js";
import {
  animatedEmojiToUrl,
  colorANSI,
  loggerBot,
  replyEmbed,
  toColorANSI,
} from "../utils/Utils";
import {
  ContextMessageCommand,
  ContextUserCommand,
  CustomClient,
} from "../utils/types";
import { config } from "../config";

const handleInteractionError = async (
  interaction: Interaction,
  error: any,
  commandName: string,
  type: string = "command"
) => {
  loggerBot(`Error executing ${type} ${commandName}: ${error}`, true);

  if (interaction.isChatInputCommand()) {
    const commandInteraction = interaction as ChatInputCommandInteraction;
    if (commandInteraction.replied || commandInteraction.deferred) {
      await replyEmbed(interaction, {
        title: "Error",
        description: `There was an error executing this ${type}!`,
        type: "error",
        followUp: true,
      });
    } else {
      await replyEmbed(interaction, {
        title: "Error",
        description: `There was an error executing this ${type}!`,
        type: "error",
      });
    }
  } else if (interaction.isContextMenuCommand()) {
    const commandInteraction = interaction as ContextMenuCommandInteraction;
    if (commandInteraction.replied || commandInteraction.deferred) {
      await replyEmbed(interaction, {
        title: "Error",
        description: `There was an error executing this ${type}!`,
        type: "error",
        followUp: true,
      });
    } else {
      await replyEmbed(interaction, {
        title: "Error",
        description: `There was an error executing this ${type}!`,
        type: "error",
      });
    }
  } else if (interaction.isMessageComponent()) {
    const messageComponentInteraction =
      interaction as MessageComponentInteraction;
    if (
      messageComponentInteraction.replied ||
      messageComponentInteraction.deferred
    ) {
      await replyEmbed(interaction, {
        title: "Error",
        description: `There was an error executing this ${type}!`,
        type: "error",
        followUp: true,
      });
    } else {
      await replyEmbed(interaction, {
        title: "Error",
        description: `There was an error executing this ${type}!`,
        type: "error",
      });
    }
  } else {
    await replyEmbed(interaction, {
      title: "Error",
      description: `There was an error executing this ${type}!`,
      type: "error",
    });
  }
};

export default (client: CustomClient): void => {
  client.on("interactionCreate", async (interaction: Interaction) => {
    // Slash Commands
    if (interaction.isChatInputCommand()) {
      const command = client.slashCommands.get(interaction.commandName);

      if (!command) return;

      try {
        await command.execute(interaction, client);
      } catch (error) {
        handleInteractionError(interaction, error, interaction.commandName);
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
        handleInteractionError(
          interaction,
          error,
          interaction.commandName,
          "autocomplete"
        );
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
                url: animatedEmojiToUrl(config.media.emojis.alert),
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

      if (!button) return;
      try {
        await button.execute(interaction, client);
      } catch (error) {
        handleInteractionError(
          interaction,
          error,
          interaction.customId,
          "button"
        );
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
        handleInteractionError(
          interaction,
          error,
          interaction.customId,
          "select menu"
        );
      }
    }
  });
};
