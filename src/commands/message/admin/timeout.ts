import { PermissionFlagsBits } from "discord.js";
import type { MessageCommand } from "../../../utils/types";
import {
  loggerBot,
  parseDurationMs,
  replyEmbed,
  resolveGuildMember,
  sendAdminLog,
} from "../../../utils/Utils";

const MAX_TIMEOUT_MS = 28 * 24 * 60 * 60 * 1000;

const command: MessageCommand = {
  name: "timeout",
  description: "Times out a user for a specified duration (e.g. 60s, 10m, 1h)",
  usage: "timeout <user> <duration> [reason]",
  permissions: [PermissionFlagsBits.ModerateMembers],
  execute: async (message, args) => {
    const user = await resolveGuildMember(message, args[0]);
    const durationRaw = args[1];
    const reason = args.slice(2).join(" ") || "No reason provided.";

    if (!user || !durationRaw) {
      return replyEmbed(message, {
        title: "Error",
        description: "Usage: `timeout <user> <duration> [reason]`",
        type: "error",
      });
    }

    const durationMs = parseDurationMs(durationRaw);
    if (!durationMs || durationMs <= 0 || durationMs > MAX_TIMEOUT_MS) {
      return replyEmbed(message, {
        title: "Error",
        description: "Invalid duration (e.g. `30s`, `10m`, `2h`, max 28d).",
        type: "error",
      });
    }

    if (
      !message.guild.members.me?.permissions.has(
        PermissionFlagsBits.ModerateMembers,
      )
    ) {
      return replyEmbed(message, {
        title: "Error",
        description: "I do not have permission to timeout members.",
        type: "error",
      });
    }

    try {
      await user.timeout(durationMs, reason);
      await replyEmbed(message, {
        title: "Timeout Successful",
        description: `${user.user.username} has been timed out for ${durationRaw}. Reason: ${reason}`,
        type: "success",
      });
      await sendAdminLog(
        message.guild,
        `${message.author.username} timed out ${user.user.username} for ${durationRaw}. Reason: ${reason}`,
      );
    } catch (error) {
      loggerBot(`Error timing out user: ${error}`, true);
      await replyEmbed(message, {
        title: "Error",
        description: "Failed to timeout user.",
        type: "error",
      });
    }
  },
};

export default command;
