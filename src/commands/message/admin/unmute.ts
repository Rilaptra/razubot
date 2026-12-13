import { PermissionFlagsBits } from "discord.js";
import type { MessageCommand } from "../../../utils/types";
import {
  loggerBot,
  replyEmbed,
  resolveGuildMember,
  sendAdminLog,
} from "../../../utils/Utils";

const command: MessageCommand = {
  name: "unmute",
  description: "Unmutes a user",
  usage: "unmute <user> [reason]",
  permissions: [PermissionFlagsBits.ModerateMembers],
  execute: async (message, args) => {
    const user = await resolveGuildMember(message, args[0]);
    const reason = args.slice(1).join(" ") || "No reason provided.";

    if (!user) {
      return replyEmbed(message, {
        title: "Error",
        description: "Please mention a valid user to unmute.",
        type: "error",
      });
    }

    const mutedRole = message.guild.roles.cache.find((r) => r.name === "Muted");
    if (!mutedRole) {
      return replyEmbed(message, {
        title: "Error",
        description: "Muted role not found.",
        type: "error",
      });
    }

    try {
      await user.roles.remove(mutedRole, reason);
      await replyEmbed(message, {
        title: "Unmute Successful",
        description: `${user.user.username} has been unmuted. Reason: ${reason}`,
        type: "success",
      });
      await sendAdminLog(
        message.guild,
        `${message.author.username} unmuted ${user.user.username}. Reason: ${reason}`,
      );
    } catch (error) {
      loggerBot(`Error unmuting user: ${error}`, true);
      await replyEmbed(message, {
        title: "Error",
        description: "Failed to unmute user.",
        type: "error",
      });
    }
  },
};

export default command;
