import { ActionRowBuilder, StringSelectMenuBuilder } from "discord.js";
import { replyEmbed } from "../../../utils/Utils";
import { MessageCommand } from "../../../utils/types";

export = {
  name: "commands",
  description: "Shows all available commands",
  usage: "commands",
  execute: async (message, args, client) => {
    message.reply({
      embeds: [
        {
          title: "Command List",
          timestamp: new Date().toISOString(),
          footer: {
            text: client.user?.username || "",
            icon_url: client.user?.displayAvatarURL(),
          },
        },
      ],
      components: [
        new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
          new StringSelectMenuBuilder()
            .setCustomId("commands")
            .setPlaceholder("Select a command")
            .addOptions(
              client.commands.map((command) => ({
                label: command.name,
                value: command.name,
              }))
            )
        ),
      ],
    });
  },
} as MessageCommand;
