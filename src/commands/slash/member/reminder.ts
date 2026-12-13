import {
  ApplicationIntegrationType,
  InteractionContextType,
  MessageFlags,
  SlashCommandBuilder,
} from "discord.js";
import { ReminderRepo } from "../../../database/db";
import type { SlashCommand } from "../../../utils/types";
import { buildEmbed, loggerBot } from "../../../utils/Utils";

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setIntegrationTypes(
      ApplicationIntegrationType.GuildInstall,
      ApplicationIntegrationType.UserInstall,
    )
    .setContexts(
      InteractionContextType.Guild,
      InteractionContextType.BotDM,
      InteractionContextType.PrivateChannel,
    )
    .setName("reminder")
    .setDescription("Set a reminder")
    .addIntegerOption((option) =>
      option
        .setName("hour")
        .setDescription("Hour (0-23)")
        .setMinValue(0)
        .setMaxValue(23)
        .setRequired(true),
    )
    .addIntegerOption((option) =>
      option
        .setName("minute")
        .setDescription("Minute (0-59)")
        .setMinValue(0)
        .setMaxValue(59)
        .setRequired(true),
    )
    .addIntegerOption((option) =>
      option
        .setName("second")
        .setDescription("Second (0-59)")
        .setMinValue(0)
        .setMaxValue(59)
        .setRequired(true),
    )
    .addStringOption((option) =>
      option.setName("task").setDescription("Task").setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("date")
        .setDescription("Date (DD/MM/YY)")
        .setRequired(false)
        .setAutocomplete(true),
    ),
  autocomplete: async (interaction) => {
    const focusedValue = interaction.options.getFocused().toLowerCase();
    const choices: Array<{ name: string; value: string }> = [];
    const today = new Date();

    for (let i = 0; i < 30; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      const day = String(date.getDate()).padStart(2, "0");
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const year = String(date.getFullYear()).slice(-2);

      const label = `${day}/${month}/${date.getFullYear()}`;
      if (label.toLowerCase().includes(focusedValue)) {
        choices.push({ name: label, value: `${day}/${month}/${year}` });
      }
      if (choices.length >= 25) break;
    }

    await interaction.respond(choices);
  },
  execute: async (interaction, client) => {
    const hours = interaction.options.getInteger("hour", true);
    const minutes = interaction.options.getInteger("minute", true);
    const seconds = interaction.options.getInteger("second", true);
    const task = interaction.options.getString("task", true);
    const dateString = interaction.options.getString("date");

    let reminderDate: Date;
    if (dateString) {
      const [day, month, rawYear] = dateString.split("/").map(Number);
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
        month > 12 ||
        rawYear < 0
      ) {
        await interaction.reply({
          content: "Invalid date format. Please use `DD/MM/YY`.",
          flags: MessageFlags.Ephemeral,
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
        seconds,
      );
      if (reminderDate.getTime() <= Date.now()) {
        reminderDate.setDate(reminderDate.getDate() + 1);
      }
    }

    ReminderRepo.create(interaction.user.id, task, reminderDate.getTime());
    client.scheduler.reschedule();
    loggerBot(`Reminder set for ${reminderDate.toISOString()} (${task})`);

    await interaction.reply({
      embeds: [
        buildEmbed(interaction, {
          title: "Reminder set",
          description: `- Time: ${reminderDate.toLocaleString()} (<t:${Math.floor(reminderDate.getTime() / 1000)}:R>)\n- Task: ${task}`,
          type: "success",
          footer: "user",
        }),
      ],
      flags: MessageFlags.Ephemeral,
    });
  },
};

export default command;
