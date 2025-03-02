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
        return replyEmbed(message, {
          title: `Command Not Found ${config.media.emojis.nope}`,
          description: `The command \`${args[0]}\` does not exist ${config.media.emojis.alert}. Try \`${config.prefix}help\` to see all available commands.`,
          type: "error",
        });
      }
      return replyEmbed(message, {
        title: `${config.media.emojis.alert} Command Information: **${args[0]}** ${config.media.emojis.alert}`,
        description: `Here's the detailed information you requested! 📜🔍`,
        fields: [
          {
            name: `${config.media.emojis.arrow_kanan} **Usage**`,
            value: `\`${config.prefix}${command.usage}\``,
            inline: true,
          },
          {
            name: `${config.media.emojis.arrow_kanan} **Description**`,
            value: `${command.description} 🚀`,
            inline: true,
          },
        ],
        footer: {
          text: `Have a great day! ${config.media.emojis.yeap}`,
          icon_url: client.user?.displayAvatarURL() || "",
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
      (command: MessageCommand) =>
        command.category === "admin" || command.requiredPermissions
    );
    if (adminCommands.length > 0) {
      fields.push({
        name: `${config.media.emojis.crown} **Admin Commands**`,
        value: `***This command is only available to admins***`,
      });
      fields.push(
        ...adminCommands.map((command: MessageCommand) => ({
          name: `${config.prefix}${command.name}`,
          value: `- Usage: \`${config.prefix}${command.usage}\`\n - ***${command.description}***`,
          inline: true,
        }))
      );
    }

    const memberCommands = commandsArray.filter(
      (command: MessageCommand) => command.category === "member"
    );
    if (memberCommands.length > 0) {
      fields.push({
        name: `${config.media.emojis.yeap} **Member Commands**`,
        value: `***These command is available for all members***`,
      });
      fields.push(
        ...memberCommands.map((command: MessageCommand) => ({
          name: `${config.prefix}${command.name}`,
          value: `- Usage: \`${config.prefix}${command.usage}\`\n - ***${command.description}***`,
          inline: true,
        }))
      );
    }

    await replyEmbed(message, {
      title: `${config.media.emojis.faq} **Command List** ${config.media.emojis.faq}`,
      description: `Here are all available commands: ${config.media.emojis.yeap}`,
      fields,
      color: 0x00ffff,
      footer: {
        text: `Requested by ${message.author.username}`,
        icon_url: message.author.displayAvatarURL() || "",
      },
      thumbnail: {
        url: config.media.images.commandList,
      },
    });
  },
} as MessageCommand;
