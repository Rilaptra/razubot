import { SlashCommandBuilder } from "discord.js";
import { SlashCommand } from "../../../utils/types";
import { createErrorEmbed, loggerBot } from "../../../utils/Utils";
import Reminder from "../../../database/models/Reminder";

export = {
  data: new SlashCommandBuilder()
    .setName("resetreminders")
    .setDescription("Reset all reminders"),
  execute: async (interaction, client) => {
    if (!interaction.memberPermissions?.has("Administrator"))
      return interaction.reply({
        embeds: [
          createErrorEmbed({
            message: "You do not have permission to use this command!",
            code: "INSUFFICIENT_PERMISSIONS",
            status: 403,
          }),
        ],
        ephemeral: true,
      });
    try {
      await Reminder.deleteMany();
      await interaction.reply({
        embeds: [
          {
            title: "Reminders reset",
            color: 0x00ff00,
            timestamp: new Date().toISOString(),
            description: "All reminders have been reset",
            footer: {
              text: client.user?.username || "",
              icon_url: client.user?.displayAvatarURL(),
            },
          },
        ],
        ephemeral: true,
      });
    } catch (error) {
      loggerBot(`Error resetting reminders: ${error}`, true);
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            message: "Error resetting reminders",
            code: "DATABASE_ERROR",
            status: 500,
          }),
        ],
      });
    }
  },
} as SlashCommand;
