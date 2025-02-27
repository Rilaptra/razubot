import { ChannelType, GuildTextBasedChannel, Message, Client, PermissionFlagsBits } from "discord.js";
import { MessageCommand } from "../../../utils/types";
import { replyEmbed } from "../../../utils/Utils";

export = {
  name: "slowmode",
  description: "Sets slow mode for a channel with a specified duration",
  usage: "slowmode <duration>",
  permissions: [PermissionFlagsBits.ManageChannels],
  execute: async (message: Message, args: string[], client: Client) => {
    const duration = parseInt(args[0]);
    const channel = message.channel as GuildTextBasedChannel;

    if (!message.guild) {
      return message.reply({
        embeds: [
          {
            title: "Error",
            description: "This command can only be used in guild channels.",
            color: 0xff0000, // Red
          },
        ],
      });
    }

    if (isNaN(duration) || duration < 0) {
      return message.reply({
        embeds: [
          {
            title: "Error",
            description: "Please enter a valid duration in seconds.",
            color: 0xff0000, // Red
          },
        ],
      });
    }

    if (channel.type !== ChannelType.GuildText) {
      return message.reply({
        embeds: [
          {
            title: "Error",
            description: "This command can only be used in text channels.",
            color: 0xff0000, // Red
          },
        ],
      });
    }

    try {
      await channel.setRateLimitPerUser(duration);

      replyEmbed(message, {
        title: "Slow Mode Updated",
        description: `Slow mode has been set to ${duration} seconds.`,
        type: "success",
      });

      // Logging to designated channel
      const adminLogChannel = message.guild.channels.cache.find(
        (channel) => channel.name === "admin-logs"
      ) as GuildTextBasedChannel;

      if (adminLogChannel) {
        adminLogChannel.send(
          `${message.author.tag} set slow mode to ${duration} seconds.`
        );
      }
    } catch (error) {
      console.error("Error setting slow mode:", error);
      replyEmbed(message, {
        title: "Error",
        description: "Failed to set slow mode.",
        type: "error",
      });
    }
  },
} as MessageCommand;
