import { Message } from "discord.js";
import Reminder from "../../../database/models/Reminder";
import {
  animatedEmojiToUrl,
  loggerBot,
  replyEmbed,
} from "../../../utils/Utils";
import { MessageCommand } from "../../../utils/types";
import { config } from "../../../config";

export = {
  name: "reminder",
  description: "Set a reminder",
  usage: "reminder <hour> <minute> <second> <task> [date (DD/MM/YY)](optional)",
  category: "member",
  execute: async (message: Message, args: string[]) => {
    const hours = parseInt(args[0]);
    const minutes = parseInt(args[1]);
    const seconds = parseInt(args[2]);
    const task = args[3];
    const dateString = args[4] || "";
    let reminderDate;
    if (isNaN(hours) || isNaN(minutes) || isNaN(seconds) || !task)
      return await replyEmbed(message, {
        title: "Invalid arguments",
        type: "error",
        description:
          "Usage: `reminder <hour> <minute> <second> <task> [date (DD/MM/YY)](optional)`",
      });
    if (dateString) {
      const [day, month, year] = dateString.split("/").map(Number);
      reminderDate = new Date(
        2000 + year,
        month - 1,
        day,
        hours,
        minutes,
        seconds
      );
      // Basic validation (not as robust as moment)
      if (
        isNaN(reminderDate.getTime()) ||
        day < 1 ||
        day > 31 ||
        month < 1 ||
        month > 12 ||
        year < 0
      ) {
        return await replyEmbed(message, {
          title: "Invalid date format",
          type: "error",
        });
      }
    } else {
      const now = new Date();
      reminderDate = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        hours,
        minutes,
        seconds
      );
    }

    loggerBot(`Reminder set ${reminderDate}. Task: ${task}`);

    const reminder = await Reminder.create({
      date: reminderDate.getTime(),
      task: task || "",
      user: message.author.id,
    });

    setTimeout(async () => {
      const user = await message.client.users.fetch(reminder.user);
      loggerBot(`Sending reminder to ${user.username}`);
      user.send({
        embeds: [
          {
            thumbnail: {
              url: "https://cdn-icons-png.flaticon.com/512/1792/1792931.png",
            },
            title: "🔔 Reminder Notification 🔔",
            description: `# 🎉 Task: **${reminder.task}** 🚀\n\n### 🗓️ Don't forget to complete your task on time! 🕒\n\n***🌟 Keep up the great work! 🌟***`,
            footer: {
              text: message.client.user?.username || "",
              icon_url: message.client.user?.displayAvatarURL(),
            },
            timestamp: new Date().toISOString(),
            color: 0xffff00,
          },
        ],
      });
      await Reminder.deleteOne({ _id: reminder._id });
    }, reminderDate.getTime() - Date.now());

    await replyEmbed(message, {
      title: "Reminder Set!",
      fields: [
        {
          name: "Task",
          value: `\`\`\`${task || "(No task provided)"}\`\`\``,
          inline: true,
        },
        {
          name: "Time",
          value: `\`\`\`${reminderDate.toLocaleString()}\`\`\``,
          inline: true,
        },
        {
          name: "Time",
          value: `<t:${Math.floor(reminderDate.getTime() / 1000)}:R>`,
          inline: true,
        },
      ],
      color: 0x00ff00,
      thumbnail: {
        url: animatedEmojiToUrl(config.media.emojis.bell),
      },
      footer: "user",
    });
  },
} as MessageCommand;
