import {
  GuildTextBasedChannel,
  PermissionFlagsBits,
  GuildMember,
  Message,
  Client,
  Role,
  TextChannel,
  NewsChannel,
  VoiceChannel,
  StageChannel,
  AnyThreadChannel,
  GuildChannel,
} from "discord.js";
import { MessageCommand } from "../../../utils/types";
import { replyEmbed } from "../../../utils/Utils";

export = {
  name: "mute",
  description: "Mutes a user for a specified duration",
  usage: "mute <user> <duration> [reason]",
  permissions: [PermissionFlagsBits.ModerateMembers],
  execute: async (message: Message, args: string[], client: Client) => {
    const user =
      message.mentions.members?.first() ||
      (args[0] ? message.guild?.members.cache.get(args[0]) : undefined);
    const duration = args[1];
    const reason = args.slice(2).join(" ") || "No reason provided.";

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
            description: "Please mention a valid user to mute.",
            color: 0xff0000, // Red
          },
        ],
      });
    }

    if (!duration) {
      return message.reply({
        embeds: [
          {
            title: "Error",
            description: "Please specify a mute duration.",
            color: 0xff0000, // Red
          },
        ],
      });
    }

    if (!message.member?.permissions.has(PermissionFlagsBits.ModerateMembers)) {
      return message.reply({
        embeds: [
          {
            title: "Error",
            description: "You do not have permission to mute members.",
            color: 0xff0000, // Red
          },
        ],
      });
    }

    if (
      !message.guild?.members.me?.permissions.has(
        PermissionFlagsBits.ModerateMembers
      )
    ) {
      return message.reply({
        embeds: [
          {
            title: "Error",
            description: "I do not have permission to mute members.",
            color: 0xff0000, // Red
          },
        ],
      });
    }

    try {
      let mutedRole = message.guild.roles.cache.find(
        (role) => role.name === "Muted"
      );

      if (!mutedRole) {
        mutedRole = await message.guild.roles.create({
          name: "Muted",
          permissions: [],
        });

        message.guild.channels.cache.forEach(async (channel) => {
          if (channel.isTextBased() && "permissionOverwrites" in channel) {
            await channel.permissionOverwrites.create(mutedRole!, {
              SendMessages: false,
              AddReactions: false,
            });
          }
        });
      }

      if (!mutedRole) {
        console.error("Muted role not found after creation.");
        return;
      }

      await user.roles.add(mutedRole);

      replyEmbed(message, {
        title: "Mute Successful",
        description: `${user.user.tag} has been muted for ${duration}. Reason: ${reason}`,
        type: "success",
      });

      // Logging to designated channel
      const adminLogChannel = message.guild.channels.cache.find(
        (channel) => channel.name === "admin-logs"
      ) as GuildTextBasedChannel;

      if (adminLogChannel) {
        adminLogChannel.send(
          `${message.author.tag} muted ${user.user.tag} for ${duration}. Reason: ${reason}`
        );
      }
    } catch (error) {
      console.error("Error muting user:", error);
      replyEmbed(message, {
        title: "Error",
        description: "Failed to mute user.",
        type: "error",
      });
    }
  },
} as MessageCommand;
