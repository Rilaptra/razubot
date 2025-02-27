import {
  GuildTextBasedChannel,
  PermissionFlagsBits,
  GuildMember,
  Message,
  Client,
} from "discord.js";
import { MessageCommand } from "../../../utils/types";
import { replyEmbed } from "../../../utils/Utils";

export = {
  name: "ban",
  description: "Bans a user from the server",
  usage: "ban <user> [reason]",
  permissions: [PermissionFlagsBits.BanMembers],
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
            description: "Please mention a valid user to ban.",
            color: 0xff0000, // Red
          },
        ],
      });
    }

    if (!message.member?.permissions.has(PermissionFlagsBits.BanMembers)) {
      return message.reply({
        embeds: [
          {
            title: "Error",
            description: "You do not have permission to ban members.",
            color: 0xff0000, // Red
          },
        ],
      });
    }

    if (
      !message.guild?.members.me?.permissions.has(
        PermissionFlagsBits.BanMembers
      )
    ) {
      return message.reply({
        embeds: [
          {
            title: "Error",
            description: "I do not have permission to ban members.",
            color: 0xff0000, // Red
          },
        ],
      });
    }

    try {
      await user.ban({ reason });
      replyEmbed(message, {
        title: "Ban Successful",
        description: `${user.user.tag} has been banned. Reason: ${reason}`,
        type: "success",
      });

      // Logging to designated channel
      const adminLogChannel = message.guild.channels.cache.find(
        (channel) => channel.name === "admin-logs"
      ) as GuildTextBasedChannel;

      if (adminLogChannel) {
        adminLogChannel.send(
          `${message.author.tag} banned ${user.user.tag}. Reason: ${reason}`
        );
      }
    } catch (error) {
      console.error("Error banning user:", error);
      replyEmbed(message, {
        title: "Error",
        description: "Failed to ban user.",
        type: "error",
      });
    }
  },
} as MessageCommand;
