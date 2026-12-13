import { Events, type Interaction } from "discord.js";
import type {
  ContextMessageCommand,
  ContextUserCommand,
  CustomClient,
} from "../utils/types";
import { ansi, loggerBot, replyEmbed } from "../utils/Utils";

async function handleInteractionError(
  interaction: Interaction,
  error: unknown,
  commandName: string,
  type = "command",
): Promise<void> {
  loggerBot(`Error executing ${type} "${commandName}": ${error}`, true);
  if (!interaction.isRepliable()) return;

  await replyEmbed(interaction, {
    title: "Error",
    description: `There was an error executing this ${type}!`,
    type: "error",
    followUp: interaction.replied || interaction.deferred,
    ephemeral: true,
  }).catch(() => {});
}

export default (client: CustomClient): void => {
  client.on(Events.InteractionCreate, async (interaction: Interaction) => {
    if (interaction.isChatInputCommand()) {
      const command = client.slashCommands.get(interaction.commandName);
      if (!command) return;

      try {
        await command.execute(interaction, client);
      } catch (error) {
        await handleInteractionError(
          interaction,
          error,
          interaction.commandName,
        );
      }
      return;
    }

    if (interaction.isAutocomplete()) {
      const command = client.slashCommands.get(interaction.commandName);
      if (!command?.autocomplete) return;

      try {
        const startNs = Bun.nanoseconds();
        await command.autocomplete(interaction, client);
        const ms = ((Bun.nanoseconds() - startNs) / 1_000_000).toFixed(1);
        loggerBot(
          `${ansi.white}Autocomplete ${ansi.yellow}${command.data.name}${ansi.white} (${ms}ms)${ansi.reset}`,
        );
      } catch (error) {
        loggerBot(
          `Autocomplete error (${interaction.commandName}): ${error}`,
          true,
        );
      }
      return;
    }

    if (interaction.isContextMenuCommand()) {
      try {
        if (interaction.isUserContextMenuCommand()) {
          const command = client.contextCommands.find(
            (cmd) =>
              cmd.category === "user" &&
              cmd.data.name === interaction.commandName,
          ) as ContextUserCommand | undefined;
          if (!command) return;
          await command.execute(interaction, client);
        } else if (interaction.isMessageContextMenuCommand()) {
          const command = client.contextCommands.find(
            (cmd) =>
              cmd.category === "message" &&
              cmd.data.name === interaction.commandName,
          ) as ContextMessageCommand | undefined;
          if (!command) return;
          await command.execute(interaction, client);
        }
      } catch (error) {
        await handleInteractionError(
          interaction,
          error,
          interaction.commandName,
          "context menu command",
        );
      }
      return;
    }

    if (interaction.isButton()) {
      const baseId = interaction.customId.split(":")[0];
      const button = client.buttonComponents.get(baseId);
      if (!button) return;

      try {
        await button.execute(interaction, client);
      } catch (error) {
        await handleInteractionError(
          interaction,
          error,
          interaction.customId,
          "button",
        );
      }
      return;
    }

    if (interaction.isStringSelectMenu()) {
      const baseId = interaction.customId.split(":")[0];
      const selectMenu = client.selectMenuComponents.get(baseId);
      if (!selectMenu) return;

      try {
        await selectMenu.execute(interaction, client);
      } catch (error) {
        await handleInteractionError(
          interaction,
          error,
          interaction.customId,
          "select menu",
        );
      }
    }
  });
};
