import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from "discord.js";

import type { MessageCommand } from "../../../utils/types";
import { replyEmbed } from "../../../utils/Utils";

const command: MessageCommand = {
  name: "rumus",
  description: "Render rumus LaTeX menjadi gambar",
  usage: "rumus <latex>",
  execute: async (message, args) => {
    if (args.length === 0) {
      return replyEmbed(message, {
        title: "Rumus tidak boleh kosong",
        type: "error",
      });
    }

    const content = args.join(" ").trim();
    const url = `https://latex.codecogs.com/png.image?\\dpi{200}\\bg{white}${encodeURIComponent(content)}`;

    const components =
      content.length <= 90
        ? [
            new ActionRowBuilder<ButtonBuilder>().addComponents(
              new ButtonBuilder()
                .setCustomId(`png:${content}`)
                .setLabel("Download PNG")
                .setStyle(ButtonStyle.Primary),
              new ButtonBuilder()
                .setCustomId(`svg:${content}`)
                .setLabel("Download SVG")
                .setStyle(ButtonStyle.Secondary),
            ),
          ]
        : [];

    await message.channel.send({ content: url, components });
  },
};

export default command;
