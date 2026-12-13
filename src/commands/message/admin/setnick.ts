import { PermissionFlagsBits } from "discord.js";
import type { MessageCommand } from "../../../utils/types";
import {
  loggerBot,
  replyEmbed,
  resolveGuildMember,
  sendAdminLog,
} from "../../../utils/Utils";

const command: MessageCommand = {
  name: "setnick",
  description: "Changes a user's nickname",
  usage: "setnick <user> <nickname>",
  permissions: [PermissionFlagsBits.ManageNicknames],
  execute: async (message, args) => {
    const user = await resolveGuildMember(message, args[0]);
    const nickname = args.slice(1).join(" ");

    if (!user || !nickname) {
      return replyEmbed(message, {
        title: "Error",
        description: "Usage: `setnick <user> <nickname>`",
        type: "error",
      });
    }

    if (
      !message.guild.members.me?.permissions.has(
        PermissionFlagsBits.ManageNicknames,
      )
    ) {
      return replyEmbed(message, {
        title: "Error",
        description: "I do not have permission to change nicknames.",
        type: "error",
      });
    }

    try {
      await user.setNickname(nickname);
      await replyEmbed(message, {
        title: "Nickname Updated",
        description: `${user.user.username}'s nickname has been changed to ${nickname}.`,
        type: "success",
      });
      await sendAdminLog(
        message.guild,
        `${message.author.username} changed ${user.user.username}'s nickname to ${nickname}.`,
      );
    } catch (error) {
      loggerBot(`Error setting nickname: ${error}`, true);
      await replyEmbed(message, {
        title: "Error",
        description: "Failed to set nickname.",
        type: "error",
      });
    }
  },
};

export default command;
