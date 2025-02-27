import { GuildTextBasedChannel, PermissionFlagsBits, GuildMember, Message, Client } from "discord.js";
import { MessageCommand } from "../../../utils/types";
import { replyEmbed } from "../../../utils/Utils";

export = {
  name: "setnick",
  description: "Changes a user's nickname",
  usage: "setnick <user> <nickname>",
  permissions: [PermissionFlagsBits.ManageNicknames],
  execute: async (message: Message, args: string[], client: Client) => {
    const user = message.mentions.members?.first() || (args[0] ? message.guild?.members.cache.get(args[0]) : undefined);
    const nickname = args.slice(1).join(" ");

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
            description: "Please mention a valid user to change the nickname.",
            color: 0xff0000, // Red
          },
        ],
      });
    }

    if (!nickname) {
      return message.reply({
        embeds: [
          {
            title: "Error",
            description: "Please specify a nickname.",
            color: 0xff0000, // Red
          },
        ],
      });
    }

    if (!message.member?.permissions.has(PermissionFlagsBits.ManageNicknames)) {
      return message.reply({
        embeds: [
          {
            title: "Error",
            description: "You do not have permission to change nicknames.",
            color: 0xff0000, // Red
          },
        ],
      });
    }

    if (!message.guild?.members.me?.permissions.has(PermissionFlagsBits.ManageNicknames)) {
      return message.reply({
        embeds: [
          {
            title: "Error",
            description: "I do not have permission to change nicknames.",
            color: 0xff0000, // Red
          },
        ],
      });
    }

    try {
      await user.setNickname(nickname);

      replyEmbed(message, {
        title: "Nickname Updated",
        description: `${user.user.tag}'s nickname has been changed to ${nickname}.`,
        type: "success",
      });

      // Logging to designated channel
      const adminLogChannel = message.guild.channels.cache.find(
        (channel) => channel.name === "admin-logs"
      ) as GuildTextBasedChannel;

      if (adminLogChannel) {
        adminLogChannel.send(
          `${message.author.tag} changed ${user.user.tag}'s nickname to ${nickname}.`
        );
      }
    } catch (error) {
      console.error("Error setting nickname:", error);
      replyEmbed(message, {
        title: "Error",
        description: "Failed to set nickname.",
        type: "error",
      });
    }
  },
} as MessageCommand;
