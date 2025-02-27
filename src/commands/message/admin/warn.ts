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
  name: "warn",
  description: "Warns a user with a reason and logs the warning",
  usage: "warn <user> <reason>",
  permissions: [PermissionFlagsBits.ModerateMembers],
  execute: async (message: Message, args: string[], client: Client) => {
    const user =
      message.mentions.members?.first() ||
      (args[0] ? message.guild?.members.cache.get(args[0]) : undefined);
    const reason = args.slice(1).join(" ") || "No reason provided.";

    if (!user) {
      return message.reply({
        embeds: [
          {
            title: "Error",
            description: "Please mention a valid user to warn.",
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
            description: "Please specify a warn reason.",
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
            description: "You do not have permission to warn members.",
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
            description: "I do not have permission to warn members.",
            color: 0xff0000, // Red
          },
        ],
      });
    }

    try {
      // TODO: Implement warning logic (e.g., store warnings in a database)

      replyEmbed(message, {
        title: "Warn Successful",
        description: `${user.user.tag} has been warned. Reason: ${reason}`,
        type: "success",
      });
      // TODO: Add logging to designated channel
    } catch (error) {
      console.error("Error warning user:", error);
      replyEmbed(message, {
        title: "Error",
        description: "Failed to warn user.",
        type: "error",
      });
    }
  },
} as MessageCommand;
