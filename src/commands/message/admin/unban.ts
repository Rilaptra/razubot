import { PermissionFlagsBits } from "discord.js";
import type { MessageCommand } from "../../../utils/types";
import { loggerBot, replyEmbed, sendAdminLog } from "../../../utils/Utils";

const command: MessageCommand = {
  name: "unban",
  description: "Unbans a user from the server",
  usage: "unban <userId> [reason]",
  permissions: [PermissionFlagsBits.BanMembers],
  execute: async (message, args) => {
    const userId = args[0]?.replace(/[<@!>]/g, "");
    const reason = args.slice(1).join(" ") || "No reason provided.";

    if (!userId || !/^\d{17,20}$/.test(userId)) {
      return replyEmbed(message, {
        title: "Error",
        description: "Please provide a valid user ID to unban.",
        type: "error",
      });
    }

    if (
      !message.guild.members.me?.permissions.has(PermissionFlagsBits.BanMembers)
    ) {
      return replyEmbed(message, {
        title: "Error",
        description: "I do not have permission to unban members.",
        type: "error",
      });
    }

    try {
      await message.guild.members.unban(userId, reason);
      await replyEmbed(message, {
        title: "Unban Successful",
        description: `User with ID \`${userId}\` has been unbanned. Reason: ${reason}`,
        type: "success",
      });
      await sendAdminLog(
        message.guild,
        `${message.author.username} unbanned user ID ${userId}. Reason: ${reason}`,
      );
    } catch (error) {
      loggerBot(`Error unbanning user: ${error}`, true);
      await replyEmbed(message, {
        title: "Error",
        description: "Failed to unban user.",
        type: "error",
      });
    }
  },
};

export default command;
