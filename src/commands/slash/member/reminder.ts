import { SlashCommandBuilder } from "discord.js";
import Reminder from "../../../database/models/Reminder";
import { SlashCommand } from "../../../utils/types";
import { loggerBot } from "../../../utils/Utils";

export = {
  data: new SlashCommandBuilder()
    .setName("reminder")
    .setDescription("Set a reminder")
    .addNumberOption((option) =>
      option.setName("hour").setDescription("Hour").setRequired(true)
    )
    .addNumberOption((option) =>
      option.setName("minute").setDescription("Minute").setRequired(true)
    )
    .addNumberOption((option) =>
      option.setName("second").setDescription("Second").setRequired(true)
    )
    .addStringOption((option) =>
      option.setName("task").setDescription("Task").setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("date")
        .setDescription("Date (DD/MM/YY)")
        .setRequired(false)
        .setAutocomplete(true)
    ),
  autocomplete: async (interaction, client) => {
    try {
      const focusedValue = interaction.options.getFocused();
      const choices = [];
      const today = new Date();

      for (let i = 0; i < 30; i++) {
        const date = new Date(today);
        date.setDate(today.getDate() + i);

        const day = date.getDate().toString().padStart(2, "0");
        const month = (date.getMonth() + 1).toString().padStart(2, "0"); // Month is 0-indexed
        const year = date.getFullYear().toString().slice(-2);

        const formattedDate = `${day}/${month}/${year}`;

        choices.push({
          name: `${day}/${month}/${date.getFullYear()}`,
          value: formattedDate,
        });
      }

      const filtered = choices.filter((choice) =>
        choice.name.toLowerCase().includes(focusedValue.toLowerCase())
      );
      await interaction.respond(filtered.slice(0, 25));
    } catch (error) {
      console.error(error);
    }
  },
  execute: async (interaction, client) => {
    const hours = interaction.options.getNumber("hour")!;
    const minutes = interaction.options.getNumber("minute")!;
    const seconds = interaction.options.getNumber("second")!;
    const task = interaction.options.getString("task");
    const dateString = interaction.options.getString("date");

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
      // Basic validation (not as robust as moment)
      if (
        isNaN(reminderDate.getTime()) ||
        day < 1 ||
        day > 31 ||
        month < 1 ||
        month > 12 ||
        year < 0
      ) {
        await interaction.reply({
          content: "Invalid date format. Please use DD/MM/YY.",
          ephemeral: true,
        });
        return;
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
      user: interaction.user.id,
    });

    setTimeout(async () => {
      const user = await client.users.fetch(reminder.user);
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
              text: client.user?.username || "",
              icon_url: client.user?.displayAvatarURL(),
            },
            timestamp: new Date().toISOString(),
            color: 0xffff00,
          },
        ],
      });
      await Reminder.deleteOne({ _id: reminder._id });
    }, reminderDate.getTime() - Date.now());

    await interaction.reply({
      embeds: [
        {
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
            url: `https://cdn-icons-png.flaticon.com/512/1792/1792931.png`,
          },
          footer: {
            text: "Don't forget!",
            icon_url: interaction.user.displayAvatarURL(),
          },
          timestamp: new Date().toISOString(),
        },
      ],
      ephemeral: true,
    });
  },
} as SlashCommand;
