import { ChannelType, PermissionFlagsBits } from "discord.js";
import type { MessageCommand } from "../../../utils/types";
import { loggerBot, replyEmbed, sendAdminLog } from "../../../utils/Utils";

const command: MessageCommand = {
  name: "slowmode",
  description: "Sets slow mode for a channel with a specified duration",
  usage: "slowmode <duration_seconds>",
  permissions: [PermissionFlagsBits.ManageChannels],
  execute: async (message, args) => {
    const duration = Number.parseInt(args[0] ?? "", 10);
    const channel = message.channel;

    if (Number.isNaN(duration) || duration < 0 || duration > 21_600) {
      return replyEmbed(message, {
        title: "Error",
        description:
          "Please enter a valid duration between 0 and 21600 seconds.",
        type: "error",
      });
    }

    if (channel.type !== ChannelType.GuildText) {
      return replyEmbed(message, {
        title: "Error",
        description: "This command can only be used in text channels.",
        type: "error",
      });
    }

    try {
      await channel.setRateLimitPerUser(duration);
      await replyEmbed(message, {
        title: "Slow Mode Updated",
        description: `Slow mode has been set to ${duration} seconds.`,
        type: "success",
      });
      await sendAdminLog(
        message.guild,
        `${message.author.username} set slow mode to ${duration} seconds in #${channel.name}.`,
      );
    } catch (error) {
      loggerBot(`Error setting slow mode: ${error}`, true);
      await replyEmbed(message, {
        title: "Error",
        description: "Failed to set slow mode.",
        type: "error",
      });
    }
  },
};

export default command;
