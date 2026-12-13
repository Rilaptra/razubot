import { PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import { ReminderRepo } from "../../../database/db";
import type { SlashCommand } from "../../../utils/types";
import { loggerBot, replyEmbed } from "../../../utils/Utils";

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName("resetreminders")
    .setDescription("Reset all reminders")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  execute: async (interaction, client) => {
    if (
      !interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)
    ) {
      return replyEmbed(interaction, {
        title: "Error",
        description: "You do not have permission to use this command!",
        color: 0xff0000,
        footer: { text: "INSUFFICIENT_PERMISSIONS | 403" },
        ephemeral: true,
      });
    }

    try {
      ReminderRepo.deleteAll();
      client.scheduler.reschedule();
      await replyEmbed(interaction, {
        title: "Reminders reset",
        description: "All reminders have been reset.",
        type: "success",
        footer: "client",
        ephemeral: true,
      });
    } catch (error) {
      loggerBot(`Error resetting reminders: ${error}`, true);
      await replyEmbed(interaction, {
        title: "Error",
        description: "Error resetting reminders.",
        type: "error",
        footer: { text: "DATABASE_ERROR | 500" },
        ephemeral: true,
      });
    }
  },
};

export default command;
