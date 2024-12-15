import { Message, EmbedBuilder, APIEmbedField } from "discord.js";
import { MessageCommand } from "../../../utils/types";
import { config } from "../../../config";
import { replyEmbed } from "../../../utils/Utils";

export = {
  name: "help",
  description: "Shows all available commands",
  usage: "help [command](optional)",
  category: "member",
  execute: async (message, args, client) => {
    if (args.length > 0) {
      const command = client.commands.get(args[0]);
      if (!command) {
        return message.reply({
          embeds: [
            {
              title: "🚫 Command tidak ditemukan",
              description: `Command ${args[0]} tidak ditemukan`,
              color: 0xff0000,
              thumbnail: {
                url: config.media.images.commandList,
              },
            },
          ],
        });
      }
      return replyEmbed(message, {
        title: `🎉✨ Command Information: ${args[0]} ✨🎉`,
        description: "Here's the detailed information you requested! 📜🔍",
        fields: [
          {
            name: "🔧 Usage",
            value: `\`${config.prefix}${command.usage}\``,
            inline: true,
          },
          {
            name: "📝 Description",
            value: `${command.description} 🚀`,
            inline: true,
          },
          {
            name: "🎈 Fun Fact",
            value:
              "Did you know? Using commands can make you feel like a wizard! 🧙‍♂️✨",
            inline: false,
          },
        ],
        footer: {
          text: "Have a great day! 🌟",
          icon_url: client.user?.displayAvatarURL(),
        },
        color: 0x00ffff,
        thumbnail: {
          url: config.media.images.commandList,
        },
      });
    }

    const fields: APIEmbedField[] = [];

    const commandsArray = Array.from(client.commands.values());

    const adminCommands = commandsArray.filter(
      (command: MessageCommand) => command.category === "admin"
    );
    if (adminCommands.length > 0) {
      fields.push({
        name: "👮‍♂️ Admin Commands",
        value: "***This command is only available to admins*** 🤫",
      });
      fields.push(
        ...adminCommands.map((command: MessageCommand) => ({
          name: `${config.prefix}${command.name} 🔥`,
          value: `- Usage: \`${config.prefix}${command.usage}\`\n - ***${command.description}*** 💬`,
          inline: true,
        }))
      );
    }

    const memberCommands = commandsArray.filter(
      (command: MessageCommand) => command.category === "member"
    );
    if (memberCommands.length > 0) {
      fields.push({
        name: "👥 Member Commands",
        value: "***These command is available for all members*** 🎉",
      });
      fields.push(
        ...memberCommands.map((command: MessageCommand) => ({
          name: `${config.prefix}${command.name} 💻`,
          value: `- Usage: \`${config.prefix}${command.usage}\`\n - ***${command.description}*** 🤔`,
          inline: true,
        }))
      );
    }

    await replyEmbed(message, {
      title: "📚 Command List",
      description: "Here are all available commands: 🎉",
      fields,
      color: 0x00ffff,
      footer: {
        text: `Requested by ${message.author.username} 👋`,
        icon_url: message.author.displayAvatarURL(),
      },
      thumbnail: {
        url: config.media.images.commandList,
      },
    });
  },
} as MessageCommand;
