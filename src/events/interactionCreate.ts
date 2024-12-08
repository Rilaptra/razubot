import { Interaction } from "discord.js";
import { Utils } from "../utils/Utils";

export default (client: any): void => {
  client.on("interactionCreate", async (interaction: Interaction) => {
    if (!interaction.isChatInputCommand()) return;

    const command = client.slashCommands.get(interaction.commandName);

    if (!command) return;

    try {
      await command.execute(interaction, client);
    } catch (error) {
      Utils.log(`Error executing slash command: ${error}`, true);
      const errorEmbed = Utils.createErrorEmbed({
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
  });
};
