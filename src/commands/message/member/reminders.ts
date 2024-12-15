import { Message } from "discord.js";
import { MessageCommand } from "../../../utils/types";
import Reminder from "../../../database/models/Reminder";
import { replyEmbed } from "../../../utils/Utils";
import { config } from "../../../config";

export = {
  name: "reminders",
  description: "Shows all your reminders",
  usage: "reminders",
  category: "member",

  execute: async (message: Message) => {
    const reminders = await Reminder.find({ user: message.author.id });

    if (reminders.length === 0) {
      return await replyEmbed(message, {
        title: "No reminders found",
        description: "You have no reminders set.",
        type: "error",
      });
    }

    return await replyEmbed(message, {
      title: "Your reminders",
      type: "success",
      fields: reminders.map((reminder) => ({
        name: reminder.task,
        value: `- Date:\n - ${new Date(
          parseInt(reminder.date)
        ).toLocaleString()}\n - <t:${parseInt(reminder.date) / 1000}:R>`,
        inline: true,
      })),
      footer: "user",
      thumbnail: {
        url: config.media.images.reminder,
      },
    });
  },
} as MessageCommand;
