import { AttachmentBuilder } from "discord.js";
import { ButtonComponent } from "../../utils/types";
import axios from "axios";
import { animatedEmojiToUrl, replyEmbed } from "../../utils/Utils";
import { config } from "../../config";

export = {
  customId: "svg",
  execute: async (interaction, client) => {
    const { customId } = interaction;

    const [_, rumus] = customId.split(":");

    if (!rumus) {
      return replyEmbed(interaction, {
        title: "Format customId tidak valid",
        description: "CustomId harus berformat 'svg:<latex_rumus>'",
        type: "error",
      });
    }

    await interaction.deferReply();

    try {
      const res = await axios.get(
        `http://latex.codecogs.com/svg.image?${rumus
          .trim()
          .replaceAll(" ", "&space;")}`
      );

      if (!res.data) {
        return replyEmbed(interaction, {
          title: "Rumus tidak ditemukan atau error pada server codecogs",
          type: "error",
          editReply: true,
        });
      }

      const attachment = new AttachmentBuilder(Buffer.from(res.data), {
        name: "math.svg",
      });

      interaction.editReply({
        embeds: [
          {
            title: "Download Success!",
            color: 0x00ff00,
            timestamp: new Date().toISOString(),
            footer: {
              text: interaction.user.username,
              icon_url: interaction.user.displayAvatarURL(),
            },
            thumbnail: { url: animatedEmojiToUrl(config.media.emojis.yeap) },
          },
        ],
        files: [attachment], // Kirim attachment
      });
    } catch (error) {
      console.error("Error saat mendapatkan gambar LaTeX:", error);
      replyEmbed(interaction, {
        title: "Terjadi Kesalahan",
        description: "Gagal memproses rumus LaTeX atau server tidak merespon.",
        type: "error",
        editReply: true,
      });
    }
  },
} as ButtonComponent;
