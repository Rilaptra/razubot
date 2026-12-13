import { ChannelType, PermissionFlagsBits } from "discord.js";
import type { MessageCommand } from "../../../utils/types";
import { loggerBot, replyEmbed, sendAdminLog } from "../../../utils/Utils";

const command: MessageCommand = {
  name: "purge",
  description: "Deletes messages in the channel (max 100)",
  usage: "purge <amount> [filter: bots|users|regex <regex>]",
  permissions: [PermissionFlagsBits.ManageMessages],
  execute: async (message, args) => {
    const amount = Number.parseInt(args[0] ?? "", 10);
    const filterType = args[1]?.toLowerCase();
    const filterRegex = args.slice(2).join(" ");

    if (Number.isNaN(amount) || amount <= 0 || amount > 100) {
      return replyEmbed(message, {
        title: "Error",
        description: "Please enter a valid number between 1 and 100.",
        type: "error",
      });
    }

    const channel = message.channel;
    if (channel.type !== ChannelType.GuildText) {
      return replyEmbed(message, {
        title: "Error",
        description: "This command can only be used in text channels.",
        type: "error",
      });
    }

    try {
      let messages = await channel.messages.fetch({
        limit: Math.min(amount + 1, 100),
      });

      if (filterType === "bots") {
        messages = messages.filter((msg) => msg.author.bot);
      } else if (filterType === "users") {
        messages = messages.filter((msg) => !msg.author.bot);
      } else if (filterType === "regex" && filterRegex) {
        const regex = new RegExp(filterRegex);
        messages = messages.filter((msg) => regex.test(msg.content));
      }

      const deleted = await channel.bulkDelete(messages, true);
      const notice = await channel.send(
        `Successfully deleted ${deleted.size} messages.`,
      );
      setTimeout(() => void notice.delete().catch(() => {}), 2_500);

      await sendAdminLog(
        message.guild,
        `${message.author.username} purged ${deleted.size} messages. Filter: ${filterType ?? "none"}`,
      );
    } catch (error) {
      loggerBot(`Error purging messages: ${error}`, true);
      await replyEmbed(message, {
        title: "Error",
        description: "Failed to delete messages.",
        type: "error",
      });
    }
  },
};

export default command;
