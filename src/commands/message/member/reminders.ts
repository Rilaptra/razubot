import { Colors, Message } from "discord.js";
import { MessageCommand } from "../../../utils/types";
import Reminder from "../../../database/models/Reminder";
import {
  animatedEmojiToUrl,
  loggerBot,
  replyEmbed,
} from "../../../utils/Utils";
import { config } from "../../../config";

export = {
  name: "reminders",
  description: "Shows all your reminders",
  usage: "reminders",
  execute: async (message: Message) => {
    try {
      const reminders = await Reminder.find({ user: message.author.id });

      if (reminders.length === 0)
        return await replyEmbed(message, {
          title: "No reminders found",
          description: "You have no reminders set.",
          type: "error",
          footer: "user",
        });

      return await replyEmbed(message, {
        title: "Your reminders",
        type: "success",
        fields: reminders.map((reminder) => ({
          name: reminder.task || "No task provided",
          value: `- Date: ${new Date(
            parseInt(reminder.date)
          ).toLocaleString()}\n- Time: <t:${Math.floor(
            parseInt(reminder.date) / 1000
          )}:R>`,
          inline: true,
        })),
        color: Colors.Green,
        thumbnail: {
          url: animatedEmojiToUrl(config.media.emojis.bell),
        },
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
} as MessageCommand;
