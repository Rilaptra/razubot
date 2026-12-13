import { ReminderRepo } from "../../../database/db";
import type { MessageCommand } from "../../../utils/types";
import { loggerBot, replyEmbed } from "../../../utils/Utils";

const command: MessageCommand = {
  name: "resetreminders",
  description: "Reset all reminders",
  usage: "resetreminders",
  execute: async (message, _args, client) => {
    try {
      ReminderRepo.deleteAll();
      client.scheduler.reschedule();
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
};

export default command;
