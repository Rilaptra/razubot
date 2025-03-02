import {
  ChannelType,
  GuildTextBasedChannel,
  Message,
  Client,
  PermissionFlagsBits,
} from "discord.js";
import { MessageCommand } from "../../../utils/types";
import { replyEmbed } from "../../../utils/Utils";

export = {
  name: "purge",
  description: "Deletes messages in the channel",
  usage: "purge <amount> [filter: bots|users|regex <regex>]",
  permissions: [PermissionFlagsBits.ManageMessages],
  execute: async (message: Message, args: string[], client: Client) => {
    const amount = parseInt(args[0]);
    const filterType = args[1];
    const filterRegex = args.slice(2).join(" ");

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

    if (isNaN(amount) || amount <= 0) {
      return message.reply({
        embeds: [
          {
            title: "Error",
            description: "Please enter a valid number of messages to delete.",
            color: 0xff0000, // Red
          },
        ],
      });
    }

    const channel = message.channel as GuildTextBasedChannel;
    if (channel.type !== ChannelType.GuildText) {
      return message.reply({
        embeds: [
          {
            title: "Error",
            description: "This command can only be used in text channels.",
            color: 0xff0000, // Red
          },
        ],
      });
    }

    try {
      let messages = await channel.messages.fetch({ limit: amount + 1 });

      if (filterType === "bots") {
        messages = messages.filter((msg) => msg.author.bot);
      } else if (filterType === "users") {
        // TODO: Implement user filtering
      } else if (filterType === "regex" && filterRegex) {
        const regex = new RegExp(filterRegex);
        messages = messages.filter((msg) => regex.test(msg.content));
      }

      await channel.bulkDelete(messages);
      const res = await channel.send(
        `Successfully deleted ${messages.size} messages.`
      );
      setTimeout(() => res.delete(), 2 * 1000);

      // Logging to designated channel
      const adminLogChannel = message.guild.channels.cache.find(
        (channel) => channel.name === "admin-logs"
      ) as GuildTextBasedChannel;

      if (adminLogChannel) {
        adminLogChannel.send(
          `${message.author.tag} purged ${messages.size} messages. Filter: ${filterType}. Regex: ${filterRegex}`
        );
      }
    } catch (error) {
      console.error("Error purging messages:", error);
      message.reply({
        embeds: [
          {
            title: "Error",
            description: "Failed to delete messages.",
            color: 0xff0000, // Red
          },
        ],
      });
    }
  },
} as MessageCommand;
