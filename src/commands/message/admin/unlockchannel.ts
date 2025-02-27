import { ChannelType, GuildTextBasedChannel, Message, Client, PermissionFlagsBits } from "discord.js";
import { MessageCommand } from "../../../utils/types";
import { replyEmbed } from "../../../utils/Utils";

export = {
  name: "unlockchannel",
  description: "Allows new messages to be sent in a channel",
  usage: "unlockchannel [reason]",
  permissions: [PermissionFlagsBits.ManageChannels],
  execute: async (message: Message, args: string[], client: Client) => {
    const reason = args.join(" ") || "No reason provided.";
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
      await channel.permissionOverwrites.delete(message.guild.roles.everyone);

      replyEmbed(message, {
        title: "Channel Unlocked",
        description: `This channel has been unlocked. Reason: ${reason}`,
        type: "success",
      });

      // Logging to designated channel
      const adminLogChannel = message.guild.channels.cache.find(
        (channel) => channel.name === "admin-logs"
      ) as GuildTextBasedChannel;

      if (adminLogChannel) {
        adminLogChannel.send(
          `${message.author.tag} unlocked channel. Reason: ${reason}`
        );
      }
    } catch (error) {
      console.error("Error unlocking channel:", error);
      replyEmbed(message, {
        title: "Error",
        description: "Failed to unlock channel.",
        type: "error",
      });
    }
  },
} as MessageCommand;
