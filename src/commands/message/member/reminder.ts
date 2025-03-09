import { Colors, APIEmbed } from "discord.js";
import Reminder from "../../../database/models/Reminder";
import { MessageCommand } from "../../../utils/types";
import {
  animatedEmojiToUrl,
  loggerBot,
  replyEmbed,
} from "../../../utils/Utils";
import { config } from "../../../config";

export = {
  name: "reminder",
  description: "Set a reminder",
  usage: "<hour> <minute> <second> <task> [date (DD/MM/YY)]",
  example: "10 30 00 Do laundry 25/12/24",
  execute: async (message, args, client) => {
    if (args.length < 4) {
      return replyEmbed(message, {
        title: "Invalid arguments",
        type: "error",
        description:
          "Usage: `reminder <hour> <minute> <second> <task> [date (DD/MM/YY)](optional)`",
      });
    }

    const hours = parseInt(args[0]);
    const minutes = parseInt(args[1]);
    const seconds = parseInt(args[2]);
    const task = args
      .slice(3, args.length - (args.length > 6 ? 3 : 0))
      .join(" ");
    const dateString =
      args.length > 6
        ? args.slice(-1)[0]
        : args.length === 6
        ? args.slice(-1)[0]
        : undefined;

    if (isNaN(hours) || isNaN(minutes) || isNaN(seconds)) {
      return message.reply(
        "Invalid time format. Please use numbers for hour, minute, and second."
      );
    }

    let reminderDate;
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
      if (
        isNaN(reminderDate.getTime()) ||
        day < 1 ||
        day > 31 ||
        month < 1 ||
        month > 12 ||
        year < 0
      ) {
        return message.reply("Invalid date format. Please use DD/MM/YY.");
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
      const user = await client.users.fetch(reminder.user);
      loggerBot(`Sending reminder to ${user.username}`);
      user.send({
        embeds: [
          {
            thumbnail: {
              url: animatedEmojiToUrl(config.media.emojis.announcement),
            },
            title: `${config.media.emojis.bell} Reminder Notification! ${config.media.emojis.bell}`,
            description: `- Task: \n\`\`\`${
              reminder.task
            }**\`\`\`\n- Task is due <t:${Math.floor(
              reminderDate.getTime() / 1000
            )}:R>!`,
            footer: {
              text: user?.username || "",
              icon_url: user?.displayAvatarURL(),
            },
            timestamp: new Date().toISOString(),
            color: Colors.Yellow,
          },
        ],
      });
      await Reminder.deleteOne({ _id: reminder._id });
    }, reminderDate.getTime() - Date.now());

    await message.reply({
      embeds: [
        (await replyEmbed(message, {
          title: "Reminder set",
          description: `- Reminder set for ${new Date(
            reminderDate
          ).toLocaleString()} (<t:${Math.floor(
            reminderDate.getTime() / 1000
          )}:R>)\n- Task: ${task || "(No task provided)"}`,
          type: "success",
          footer: "user",
          onlyEmbed: true,
        })) as APIEmbed,
      ],
    });
  },
} as MessageCommand;
