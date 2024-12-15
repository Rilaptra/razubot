import { EmbedBuilder } from "discord.js";
import { MessageCommand } from "../../../utils/types";
import { createErrorEmbed, loggerBot, replyEmbed } from "../../../utils/Utils";
import Reminder from "../../../database/models/Reminder";

export = {
  name: "resetreminders",
  description: "Reset all reminders",
  usage: "resetreminders",
  execute: async (message, client) => {
    try {
      await Reminder.deleteMany();
      await replyEmbed(message, {
        title: "Reminders reset",
        type: "success",
        footer: "user",
      });
    } catch (error) {
      loggerBot(`Error resetting reminders: ${error}`, true);
      await replyEmbed(message, {
        title: "Error resetting reminders",
        type: "error",
        description: "An error occurred while resetting reminders.",
        footer: "user",
      });
    }
  },
} as MessageCommand;
