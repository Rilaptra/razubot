import {
  ApplicationIntegrationType,
  Colors,
  InteractionContextType,
  SlashCommandBuilder,
} from "discord.js";
import { config } from "../../../config";
import { ReminderRepo } from "../../../database/db";
import type { SlashCommand } from "../../../utils/types";
import {
  animatedEmojiToUrl,
  loggerBot,
  replyEmbed,
} from "../../../utils/Utils";

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setIntegrationTypes([
      ApplicationIntegrationType.GuildInstall,
      ApplicationIntegrationType.UserInstall,
    ])
    .setContexts([
      InteractionContextType.BotDM,
      InteractionContextType.Guild,
      InteractionContextType.PrivateChannel,
    ])
    .setName("reminders")
    .setDescription("Shows all your reminders"),
  execute: async (interaction) => {
    try {
      const reminders = ReminderRepo.findByUser(interaction.user.id);

      if (reminders.length === 0) {
        return replyEmbed(interaction, {
          title: "No reminders found",
          description: "You have no reminders set.",
          type: "error",
          footer: "user",
          ephemeral: true,
        });
      }

      return replyEmbed(interaction, {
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
        ephemeral: true,
      });
    } catch (error) {
      loggerBot(`Error fetching reminders: ${error}`, true);
      await replyEmbed(interaction, {
        title: "Error fetching reminders",
        type: "error",
        description: "An error occurred while fetching your reminders.",
        footer: "user",
        ephemeral: true,
      });
    }
  },
};

export default command;
