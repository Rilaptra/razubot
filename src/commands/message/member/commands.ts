import { ActionRowBuilder, StringSelectMenuBuilder } from "discord.js";

import type { MessageCommand } from "../../../utils/types";

const command: MessageCommand = {
  name: "commands",
  description: "Shows all available commands",
  usage: "commands",
  execute: async (message, _args, client) => {
    const options = Array.from(client.commands.values())
      .slice(0, 25)
      .map((cmd) => ({ label: cmd.name, value: cmd.name }));

    await message.reply({
      embeds: [
        {
          title: "Command List",
          timestamp: new Date().toISOString(),
          footer: {
            text: client.user?.username || "",
            icon_url: client.user?.displayAvatarURL(),
          },
          color: 0x00ff00,
        },
      ],
      components:
        options.length > 0
          ? [
              new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
                new StringSelectMenuBuilder()
                  .setCustomId("commands")
                  .setPlaceholder("Select a command")
                  .addOptions(options),
              ),
            ]
          : [],
    });
  },
};

export default command;
