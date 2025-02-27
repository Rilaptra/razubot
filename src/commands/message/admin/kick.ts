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
  name: "kick",
  description: "Kicks a user from the server",
  usage: "kick <user> [reason]",
  permissions: [PermissionFlagsBits.KickMembers],
  execute: async (message: Message, args: string[], client: Client) => {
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
    const user =
      message.mentions.members?.first() ||
      (args[0] ? message.guild.members.cache.get(args[0]) : undefined);
    const reason = args.slice(1).join(" ") || "No reason provided.";

    if (!user) {
      return message.reply({
        embeds: [
          {
            title: "Error",
            description: "Please mention a valid user to kick.",
            color: 0xff0000, // Red
          },
        ],
      });
    }

    if (!message.member?.permissions.has(PermissionFlagsBits.KickMembers)) {
      return message.reply({
        embeds: [
          {
            title: "Error",
            description: "You do not have permission to kick members.",
            color: 0xff0000, // Red
          },
        ],
      });
    }

    if (
      !message.guild?.members.me?.permissions.has(
        PermissionFlagsBits.KickMembers
      )
    ) {
      return message.reply({
        embeds: [
          {
            title: "Error",
            description: "I do not have permission to kick members.",
            color: 0xff0000, // Red
          },
        ],
      });
    }

    try {
      await user.kick(reason);
      replyEmbed(message, {
        title: "Kick Successful",
        description: `${user.user.tag} has been kicked. Reason: ${reason}`,
        type: "success",
      });

      // Logging to designated channel
      const adminLogChannel = message.guild.channels.cache.find(
        (channel) => channel.name === "admin-logs"
      ) as GuildTextBasedChannel;

      if (adminLogChannel) {
        adminLogChannel.send(
          `${message.author.tag} kicked ${user.user.tag}. Reason: ${reason}`
        );
      }
    } catch (error) {
      console.error("Error kicking user:", error);
      replyEmbed(message, {
        title: "Error",
        description: "Failed to kick user.",
        type: "error",
      });
    }
  },
} as MessageCommand;
