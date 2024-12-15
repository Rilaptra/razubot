import { GuildTextBasedChannel, Interaction } from "discord.js";
import {
  colorANSI,
  createErrorEmbed,
  loggerBot,
  toColorANSI,
} from "../utils/Utils";
import { SlashCommand } from "../utils/types";

export default (client: any): void => {
  client.on("interactionCreate", async (interaction: Interaction) => {
    if (interaction.isChatInputCommand()) {
      const command = client.slashCommands.get(interaction.commandName);

      if (!command) return;

      try {
        await command.execute(interaction, client);
      } catch (error) {
        loggerBot(`Error executing slash command: ${error}`, true);
        const errorEmbed = createErrorEmbed({
          message: "There was an error executing this command!",
          code: "COMMAND_ERROR",
          status: 500,
        });

        if (interaction.replied || interaction.deferred) {
          await interaction.followUp({ embeds: [errorEmbed], ephemeral: true });
        } else {
          await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
      }
    } else if (interaction.isAutocomplete()) {
      const command: SlashCommand = client.slashCommands.get(
        interaction.commandName
      );

      if (!command) return;
      if (!command.autocomplete) {
        loggerBot(
          `Autocomplete command not found: ${interaction.commandName}`,
          true
        );
        return (interaction.channel as GuildTextBasedChannel).send({
          embeds: [
            createErrorEmbed({
              code: "COMMAND_ERROR",
              message: "Autocomplete function not found!",
              status: 500,
            }),
          ],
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
        const errorEmbed = createErrorEmbed({
          message: "There was an error executing this autocomplete command!",
          code: "COMMAND_ERROR",
          status: 500,
        });

        (interaction.channel as GuildTextBasedChannel).send({
          embeds: [errorEmbed],
        });
      }
    }
  });
};
