import { PermissionFlagsBits } from "discord.js";
import type { MessageCommand } from "../../../utils/types";
import {
  loggerBot,
  replyEmbed,
  resolveGuildMember,
  sendAdminLog,
} from "../../../utils/Utils";

const command: MessageCommand = {
  name: "mute",
  description: "Mutes a user using the Muted role",
  usage: "mute <user> <duration> [reason]",
  permissions: [PermissionFlagsBits.ModerateMembers],
  execute: async (message, args) => {
    const user = await resolveGuildMember(message, args[0]);
    const duration = args[1];
    const reason = args.slice(2).join(" ") || "No reason provided.";

    if (!user) {
      return replyEmbed(message, {
        title: "Error",
        description: "Please mention a valid user to mute.",
        type: "error",
      });
    }

    if (!duration) {
      return replyEmbed(message, {
        title: "Error",
        description: "Please specify a mute duration.",
        type: "error",
      });
    }

    if (
      !message.guild.members.me?.permissions.has(
        PermissionFlagsBits.ManageRoles,
      )
    ) {
      return replyEmbed(message, {
        title: "Error",
        description: "I do not have permission to manage roles.",
        type: "error",
      });
    }

    try {
      let mutedRole = message.guild.roles.cache.find((r) => r.name === "Muted");
      if (!mutedRole) {
        mutedRole = await message.guild.roles.create({
          name: "Muted",
          permissions: [],
        });

        for (const channel of message.guild.channels.cache.values()) {
          if (channel.isTextBased() && "permissionOverwrites" in channel) {
            await channel.permissionOverwrites
              .create(mutedRole, { SendMessages: false, AddReactions: false })
              .catch(() => {});
          }
        }
      }

      await user.roles.add(mutedRole, reason);
      await replyEmbed(message, {
        title: "Mute Successful",
        description: `${user.user.username} has been muted (${duration}). Reason: ${reason}`,
        type: "success",
      });
      await sendAdminLog(
        message.guild,
        `${message.author.username} muted ${user.user.username} (${duration}). Reason: ${reason}`,
      );
    } catch (error) {
      loggerBot(`Error muting user: ${error}`, true);
      await replyEmbed(message, {
        title: "Error",
        description: "Failed to mute user.",
        type: "error",
      });
    }
  },
};

export default command;
