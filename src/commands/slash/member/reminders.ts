import { SlashCommandBuilder } from "discord.js";
import { SlashCommand } from "../../../utils/types";
import Reminder from "../../../database/models/Reminder";
import { replyEmbed } from "../../../utils/Utils";

export = {
  data: new SlashCommandBuilder()
    .setName("reminders")
    .setDescription("Shows all your reminders"),

  execute: async (interaction, client) => {
    const reminders = await Reminder.find({ user: interaction.user.id });

    if (reminders.length === 0) {
      return await replyEmbed(interaction, {
        title: "No reminders found",
        description: "You have no reminders set.",
        type: "error",
      });
    }

    return await replyEmbed(interaction, {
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
      thumbnail: "https://cdn-icons-png.flaticon.com/512/1792/1792931.png",
    });
  },
} as SlashCommand;
