import {
  GuildTextBasedChannel,
  PermissionFlagsBits,
  GuildMember,
  Message,
  Client,
} from "discord.js";
import { MessageCommand } from "../../../utils/types";
import { replyEmbed } from "../../../utils/Utils";

export = {
  name: "timeout",
  description: "Times out a user for a specified duration with a reason",
  usage: "timeout <user> <duration> <reason>",
  permissions: [PermissionFlagsBits.ModerateMembers],
  execute: async (message: Message, args: string[], client: Client) => {
    const user =
      message.mentions.members?.first() ||
      (args[0] ? message.guild?.members.cache.get(args[0]) : undefined);
    const duration = args[1];
    const reason = args.slice(2).join(" ") || "No reason provided.";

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

    if (!user) {
      return message.reply({
        embeds: [
          {
            title: "Error",
            description: "Please mention a valid user to timeout.",
            color: 0xff0000, // Red
          },
        ],
      });
    }

    if (!duration) {
      return message.reply({
        embeds: [
          {
            title: "Error",
            description: "Please specify a timeout duration.",
            color: 0xff0000, // Red
          },
        ],
      });
    }

    if (!reason) {
      return message.reply({
        embeds: [
          {
            title: "Error",
            description: "Please specify a timeout reason.",
            color: 0xff0000, // Red
          },
        ],
      });
    }

    if (!message.member?.permissions.has(PermissionFlagsBits.ModerateMembers)) {
      return message.reply({
        embeds: [
          {
            title: "Error",
            description: "You do not have permission to timeout members.",
            color: 0xff0000, // Red
          },
        ],
      });
    }

    if (
      !message.guild?.members.me?.permissions.has(
        PermissionFlagsBits.ModerateMembers
      )
    ) {
      return message.reply({
        embeds: [
          {
            title: "Error",
            description: "I do not have permission to timeout members.",
            color: 0xff0000, // Red
          },
        ],
      });
    }

    try {
      await user.timeout(parseInt(duration) * 1000, reason);

      replyEmbed(message, {
        title: "Timeout Successful",
        description: `${user.user.tag} has been timed out for ${duration}. Reason: ${reason}`,
        type: "success",
      });

      // Logging to designated channel
      const adminLogChannel = message.guild.channels.cache.find(
        (channel) => channel.name === "admin-logs"
      ) as GuildTextBasedChannel;

      if (adminLogChannel) {
        adminLogChannel.send(
          `${message.author.tag} timed out ${user.user.tag} for ${duration}. Reason: ${reason}`
        );
      }
    } catch (error) {
      console.error("Error timing out user:", error);
      replyEmbed(message, {
        title: "Error",
        description: "Failed to timeout user.",
        type: "error",
      });
    }
  },
} as MessageCommand;
