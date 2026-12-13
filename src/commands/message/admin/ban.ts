import { PermissionFlagsBits } from "discord.js";
import type { MessageCommand } from "../../../utils/types";
import {
  loggerBot,
  replyEmbed,
  resolveGuildMember,
  sendAdminLog,
} from "../../../utils/Utils";

const command: MessageCommand = {
  name: "ban",
  description: "Bans a user from the server",
  usage: "ban <user> [reason]",
  permissions: [PermissionFlagsBits.BanMembers],
  execute: async (message, args) => {
    const user = await resolveGuildMember(message, args[0]);
    const reason = args.slice(1).join(" ") || "No reason provided.";

    if (!user) {
      return replyEmbed(message, {
        title: "Error",
        description: "Please mention a valid user or provide their ID to ban.",
        type: "error",
      });
    }

    if (
      !message.guild.members.me?.permissions.has(PermissionFlagsBits.BanMembers)
    ) {
      return replyEmbed(message, {
        title: "Error",
        description: "I do not have permission to ban members.",
        type: "error",
      });
    }

    try {
      await user.ban({ reason });
      await replyEmbed(message, {
        title: "Ban Successful",
        description: `${user.user.username} has been banned. Reason: ${reason}`,
        type: "success",
      });
      await sendAdminLog(
        message.guild,
        `${message.author.username} banned ${user.user.username}. Reason: ${reason}`,
      );
    } catch (error) {
      loggerBot(`Error banning user: ${error}`, true);
      await replyEmbed(message, {
        title: "Error",
        description: "Failed to ban user.",
        type: "error",
      });
    }
  },
};

export default command;
