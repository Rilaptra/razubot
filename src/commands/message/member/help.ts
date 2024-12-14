import { Message, EmbedBuilder, APIEmbedField } from "discord.js";
import { MessageCommand } from "../../../utils/types";
import { config } from "../../../config";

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
            },
          ],
        });
      }
      const g = await message.reply("c");
      return message.reply({
        embeds: [
          {
            title: `📚 Command Information ${args[0]}`,
            fields: [
              {
                name: "Usage",
                value: `\`${config.prefix}${command.usage}\``,
              },
              {
                name: "Description",
                value: command.description,
              },
            ],
            timestamp: new Date().toISOString(),
            color: 0x00ffff,
          },
        ],
      });
    }

    const fields: APIEmbedField[] = [];

    const commandsArray = Array.from(client.commands.values());

    const adminCommands = commandsArray.filter(
      (command: MessageCommand) => command.category === "admin"
    );
    if (adminCommands.length > 0) {
      fields.push({
        name: "Admin Commands",
        value: "***This command is only available to admins***",
      });
      fields.push(
        ...adminCommands.map((command: MessageCommand) => ({
          name: `${config.prefix}${command.name}`,
          value: `- Usage: \`${config.prefix}${command.usage}\`\n - ***${command.description}***`,
        }))
      );
    }

    const memberCommands = commandsArray.filter(
      (command: MessageCommand) => command.category === "member"
    );
    if (memberCommands.length > 0) {
      fields.push({
        name: "Member Commands",
        value: "***These command is available for all members***",
      });
      fields.push(
        ...memberCommands.map((command: MessageCommand) => ({
          name: `${config.prefix}${command.name}`,
          value: `- Usage: \`${config.prefix}${command.usage}\`\n - ***${command.description}***`,
          inline: true,
        }))
      );
    }

    await message.reply({
      embeds: [
        {
          title: "📚 Command List",
          description: "Here are all available commands:",
          fields,
          timestamp: new Date().toISOString(),
          color: 0x00ffff,
          footer: {
            text: `Requested by ${message.author.username}`,
            icon_url: message.author.displayAvatarURL(),
          },
        },
      ],
    });
  },
} as MessageCommand;
