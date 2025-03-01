import { SlashCommandBuilder } from "discord.js";
import { SlashCommand } from "../../../utils/types";
import { loggerBot, replyEmbed } from "../../../utils/Utils";
import Reminder from "../../../database/models/Reminder";

export = {
  data: new SlashCommandBuilder()
    .setName("resetreminders")
    .setDescription("Reset all reminders"),
  execute: async (interaction, client) => {
    if (!interaction.memberPermissions?.has("Administrator")) {
      const errorEmbed = {
        title: "Error",
        description: "You do not have permission to use this command!",
        color: 0xff0000,
        footer: {
          text: "INSUFFICIENT_PERMISSIONS | 403",
        },
        ephemeral: true,
      };
      return replyEmbed(interaction, errorEmbed);
    }
    try {
      await Reminder.deleteMany();
      const successEmbed = {
        title: "Reminders reset",
        color: 0x00ff00,
        timestamp: new Date().toISOString(),
        description: "All reminders have been reset",
        footer: {
          text: client.user?.username || "",
          icon_url: client.user?.displayAvatarURL(),
        },
        ephemeral: true,
      };
      await replyEmbed(interaction, successEmbed);
    } catch (error) {
      loggerBot(`Error resetting reminders: ${error}`, true);
      const errorEmbed = {
        title: "Error",
        description: "Error resetting reminders",
        color: 0xff0000,
        footer: {
          text: "DATABASE_ERROR | 500",
        },
        ephemeral: true,
      };
      await replyEmbed(interaction, errorEmbed);
    }
  },
} as SlashCommand;
