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
  name: "removewarn",
  description: "Removes a warning from a user",
  usage: "removewarn <user> <warnId> [reason]",
  permissions: [PermissionFlagsBits.ModerateMembers],
  execute: async (message: Message, args: string[], client: Client) => {
    const user =
      message.mentions.members?.first() ||
      (args[0] ? message.guild?.members.cache.get(args[0]) : undefined);
    const warnId = args[1];
    const reason = args.slice(2).join(" ") || "No reason provided.";

    if (!user) {
      return message.reply({
        embeds: [
          {
            title: "Error",
            description:
              "Please mention a valid user to remove the warning from.",
            color: 0xff0000, // Red
          },
        ],
      });
    }

    if (!warnId) {
      return message.reply({
        embeds: [
          {
            title: "Error",
            description: "Please specify the ID of the warning to remove.",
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
            description: "You do not have permission to remove warnings.",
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
            description: "I do not have permission to remove warnings.",
            color: 0xff0000, // Red
          },
        ],
      });
    }

    try {
      // TODO: Implement warning removal logic (e.g., remove warning from database)

      replyEmbed(message, {
        title: "Warning Removed",
        description: `Warning with ID ${warnId} has been removed from ${user.user.tag}. Reason: ${reason}`,
        type: "success",
      });
      // TODO: Add logging to designated channel
    } catch (error) {
      console.error("Error removing warning:", error);
      replyEmbed(message, {
        title: "Error",
        description: "Failed to remove warning.",
        type: "error",
      });
    }
  },
} as MessageCommand;
