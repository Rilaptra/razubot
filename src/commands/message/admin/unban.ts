import { GuildTextBasedChannel, PermissionFlagsBits, GuildMember, Message, Client } from "discord.js";
import { MessageCommand } from "../../../utils/types";
import { replyEmbed } from "../../../utils/Utils";

export = {
  name: "unban",
  description: "Unbans a user from the server",
  usage: "unban <user> [reason]",
  permissions: [PermissionFlagsBits.BanMembers],
  execute: async (message: Message, args: string[], client: Client) => {
    const user = args[0]; // User ID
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
            description: "Please provide a valid user ID to unban.",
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
            description: "You do not have permission to unban members.",
            color: 0xff0000, // Red
          },
        ],
      });
    }

    if (!message.guild?.members.me?.permissions.has(PermissionFlagsBits.BanMembers)) {
      return message.reply({
        embeds: [
          {
            title: "Error",
            description: "I do not have permission to unban members.",
            color: 0xff0000, // Red
          },
        ],
      });
    }

    try {
      await message.guild.members.unban(user, reason);

      replyEmbed(message, {
        title: "Unban Successful",
        description: `User with ID ${user} has been unbanned. Reason: ${reason}`,
        type: "success",
      });

      // Logging to designated channel
      const adminLogChannel = message.guild.channels.cache.find(
        (channel) => channel.name === "admin-logs"
      ) as GuildTextBasedChannel;

      if (adminLogChannel) {
        adminLogChannel.send(
          `${message.author.tag} unbanned user with ID ${user}. Reason: ${reason}`
        );
      }
    } catch (error) {
      console.error("Error unbanning user:", error);
      replyEmbed(message, {
        title: "Error",
        description: "Failed to unban user.",
        type: "error",
      });
    }
  },
} as MessageCommand;
