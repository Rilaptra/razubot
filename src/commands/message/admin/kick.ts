import { PermissionFlagsBits } from "discord.js";
import type { MessageCommand } from "../../../utils/types";
import {
  loggerBot,
  replyEmbed,
  resolveGuildMember,
  sendAdminLog,
} from "../../../utils/Utils";

const command: MessageCommand = {
  name: "kick",
  description: "Kicks a user from the server",
  usage: "kick <user> [reason]",
  permissions: [PermissionFlagsBits.KickMembers],
  execute: async (message, args) => {
    const user = await resolveGuildMember(message, args[0]);
    const reason = args.slice(1).join(" ") || "No reason provided.";

    if (!user) {
      return replyEmbed(message, {
        title: "Error",
        description: "Please mention a valid user or provide their ID to kick.",
        type: "error",
      });
    }

    if (
      !message.guild.members.me?.permissions.has(
        PermissionFlagsBits.KickMembers,
      )
    ) {
      return replyEmbed(message, {
        title: "Error",
        description: "I do not have permission to kick members.",
        type: "error",
      });
    }

    try {
      await user.kick(reason);
      await replyEmbed(message, {
        title: "Kick Successful",
        description: `${user.user.username} has been kicked. Reason: ${reason}`,
        type: "success",
      });
      await sendAdminLog(
        message.guild,
        `${message.author.username} kicked ${user.user.username}. Reason: ${reason}`,
      );
    } catch (error) {
      loggerBot(`Error kicking user: ${error}`, true);
      await replyEmbed(message, {
        title: "Error",
        description: "Failed to kick user.",
        type: "error",
      });
    }
  },
};

export default command;
