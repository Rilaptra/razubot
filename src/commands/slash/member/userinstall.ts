import { SlashCommandBuilder } from "discord.js";
import { SlashCommand } from "../../../utils/types";

export = {
  data: new SlashCommandBuilder()
    .setName("userinstall")
    .setDescription("Install the bot as a user app")
    .setIntegrationTypes(1)
    .setContexts(0, 1, 2),
  execute: async (interaction, client) => {
    await interaction.reply({
      content: "Install the bot as a user app",
      ephemeral: true,
    });
  },
} as SlashCommand;
