import { ReminderRepo } from "../../../database/db";
import type { MessageCommand } from "../../../utils/types";
import { loggerBot, replyEmbed } from "../../../utils/Utils";

const DATE_RE = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/;

const command: MessageCommand = {
  name: "reminder",
  description: "Set a reminder",
  usage: "reminder <hour> <minute> <second> <task> [date (DD/MM/YY)]",
  example: "10 30 00 Do laundry 25/12/26",
  execute: async (message, args, client) => {
    if (args.length < 4) {
      return replyEmbed(message, {
        title: "Invalid arguments",
        type: "error",
        description:
          "Usage: `reminder <hour> <minute> <second> <task> [date (DD/MM/YY)]`",
      });
    }

    const hours = Number.parseInt(args[0], 10);
    const minutes = Number.parseInt(args[1], 10);
    const seconds = Number.parseInt(args[2], 10);

    if (
      Number.isNaN(hours) ||
      Number.isNaN(minutes) ||
      Number.isNaN(seconds) ||
      hours < 0 ||
      hours > 23 ||
      minutes < 0 ||
      minutes > 59 ||
      seconds < 0 ||
      seconds > 59
    ) {
      return replyEmbed(message, {
        title: "Invalid time",
        description:
          "Use valid numbers: hour (0-23), minute (0-59), second (0-59).",
        type: "error",
      });
    }

    const rest = args.slice(3);
    const lastToken = rest[rest.length - 1] ?? "";
    const dateMatch = rest.length >= 2 ? lastToken.match(DATE_RE) : null;
    const task = (dateMatch ? rest.slice(0, -1) : rest).join(" ").trim();

    if (!task) {
      return replyEmbed(message, {
        title: "Missing task",
        description: "Please provide a reminder task.",
        type: "error",
      });
    }

    let reminderDate: Date;
    if (dateMatch) {
      const day = Number.parseInt(dateMatch[1], 10);
      const month = Number.parseInt(dateMatch[2], 10);
      const rawYear = Number.parseInt(dateMatch[3], 10);
      const fullYear = rawYear < 100 ? 2000 + rawYear : rawYear;
      reminderDate = new Date(
        fullYear,
        month - 1,
        day,
        hours,
        minutes,
        seconds,
      );

      if (
        Number.isNaN(reminderDate.getTime()) ||
        day < 1 ||
        day > 31 ||
        month < 1 ||
        month > 12
      ) {
        return replyEmbed(message, {
          title: "Invalid date",
          description: "Please use `DD/MM/YY` or `DD/MM/YYYY`.",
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
        seconds,
      );
      if (reminderDate.getTime() <= Date.now()) {
        reminderDate.setDate(reminderDate.getDate() + 1);
      }
    }

    ReminderRepo.create(message.author.id, task, reminderDate.getTime());
    client.scheduler.reschedule();
    loggerBot(`Reminder set for ${reminderDate.toISOString()} (${task})`);

    await replyEmbed(message, {
      title: "Reminder set",
      description: `- Time: ${reminderDate.toLocaleString()} (<t:${Math.floor(reminderDate.getTime() / 1000)}:R>)\n- Task: ${task}`,
      type: "success",
      footer: "user",
    });
  },
};

export default command;
