import { Colors } from "discord.js";
import { config } from "../../../config";
import { ReminderRepo } from "../../../database/db";
import type { MessageCommand } from "../../../utils/types";
import {
  animatedEmojiToUrl,
  loggerBot,
  replyEmbed,
} from "../../../utils/Utils";

const command: MessageCommand = {
  name: "reminders",
  description: "Shows all your reminders",
  usage: "reminders",
  execute: async (message) => {
    try {
      const reminders = ReminderRepo.findByUser(message.author.id);

      if (reminders.length === 0) {
        return replyEmbed(message, {
          title: "No reminders found",
          description: "You have no reminders set.",
          type: "error",
          footer: "user",
        });
      }

      return replyEmbed(message, {
        title: "Your reminders",
        type: "success",
        fields: reminders.slice(0, 25).map((reminder) => ({
          name: reminder.task || "No task provided",
          value: `- Date: ${new Date(reminder.due_at).toLocaleString()}\n- Time: <t:${Math.floor(reminder.due_at / 1000)}:R>`,
          inline: true,
        })),
        color: Colors.Green,
        thumbnail: { url: animatedEmojiToUrl(config.media.emojis.bell) },
        footer: "user",
      });
    } catch (error) {
      loggerBot(`Error fetching reminders: ${error}`, true);
      await replyEmbed(message, {
        title: "Error fetching reminders",
        type: "error",
        description: "An error occurred while fetching your reminders.",
        footer: "user",
      });
    }
  },
};

export default command;
