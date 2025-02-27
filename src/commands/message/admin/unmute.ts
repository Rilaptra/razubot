import {
  GuildTextBasedChannel,
  PermissionFlagsBits,
  GuildMember,
  Message,
  Client,
  Role,
} from "discord.js";
import { MessageCommand } from "../../../utils/types";
import { replyEmbed } from "../../../utils/Utils";

export = {
  name: "unmute",
  description: "Unmutes a user",
  usage: "unmute <user> [reason]",
  permissions: [PermissionFlagsBits.ModerateMembers],
  execute: async (message: Message, args: string[], client: Client) => {
    const user =
      message.mentions.members?.first() ||
      (args[0] ? message.guild?.members.cache.get(args[0]) : undefined);
    const reason = args.slice(1).join(" ") || "No reason provided.";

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
            description: "Please mention a valid user to unmute.",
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
            description: "You do not have permission to unmute members.",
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
            description: "I do not have permission to unmute members.",
            color: 0xff0000, // Red
          },
        ],
      });
    }

    try {
      const mutedRole = message.guild.roles.cache.find(
        (role) => role.name === "Muted"
      );

      if (!mutedRole) {
        return message.reply({
          embeds: [
            {
              title: "Error",
              description:
                "Muted role not found. Please create a role named 'Muted'.",
              color: 0xff0000, // Red
            },
          ],
        });
      }

      await user.roles.remove(mutedRole);

      replyEmbed(message, {
        title: "Unmute Successful",
        description: `${user.user.tag} has been unmuted. Reason: ${reason}`,
        type: "success",
      });
      // TODO: Add logging to designated channel
    } catch (error) {
      console.error("Error unmuting user:", error);
      replyEmbed(message, {
        title: "Error",
        description: "Failed to unmute user.",
        type: "error",
      });
    }
  },
} as MessageCommand;
