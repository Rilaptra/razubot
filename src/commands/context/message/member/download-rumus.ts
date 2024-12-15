import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContextMenuCommandBuilder,
  GuildTextBasedChannel,
} from "discord.js";
import { ContextMessageCommand } from "../../../../utils/types";
import { replyEmbed } from "../../../../utils/Utils";
import axios from "axios";

export = {
  data: new ContextMenuCommandBuilder().setName("Download Rumus").setType(3),
  execute: async (interaction, client) => {
    const { content } = interaction.targetMessage;
    if (!content.includes("http://latex.codecogs.com/"))
      return replyEmbed(interaction, {
        title: "Rumus tidak ditemukan",
        type: "error",
      });
    const rumus = content.split(
      "http://latex.codecogs.com/png.image?\\dpi{200}\\bg{white}&space;"
    )[1];
    if (!rumus)
      return replyEmbed(interaction, {
        title: "Rumus tidak ditemukan",
        type: "error",
      });

    const buttons = [
      new ButtonBuilder()
        .setCustomId(`png:${rumus}`)
        .setLabel("Download PNG")
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setCustomId(`svg:${rumus}`)
        .setLabel("Download SVG")
        .setStyle(ButtonStyle.Primary),
    ];

    interaction.reply({
      components: [
        new ActionRowBuilder<ButtonBuilder>().addComponents(...buttons),
      ],
    });
  },
} as ContextMessageCommand;
