import { ButtonBuilder, ButtonStyle, AttachmentBuilder } from "discord.js";
import { ButtonComponent } from "../../utils/types";
import axios from "axios";
import { replyEmbed } from "../../utils/Utils";
import { config } from "../../config";

export = {
  customId: "png",
  execute: async (interaction, client) => {
    const { customId } = interaction;

    const [_, rumus] = customId.split(":");

    if (!rumus) {
      return replyEmbed(interaction, {
        title: "Format customId tidak valid",
        description: "CustomId harus berformat 'png:<latex_rumus>'",
        type: "error",
      });
    }

    await interaction.deferReply();

    try {
      const res = await axios.get(
        `http://latex.codecogs.com/png.image?\\huge&space;\\dpi{1280}\\bg{white}&space;${encodeURIComponent(
          rumus
        )}`,
        { responseType: "arraybuffer" } // Penting: set response type ke arraybuffer untuk mendapatkan binary data
      );

      if (!res.data) {
        return replyEmbed(interaction, {
          title: "Rumus tidak ditemukan atau error pada server codecogs",
          type: "error",
          editReply: true,
        });
      }

      const attachment = new AttachmentBuilder(res.data, { name: "math.png" }); // Buat attachment object

      interaction.editReply({
        // Gunakan editReply karena sudah melakukan deferReply
        embeds: [
          {
            title: "✅ | Gambar Berhasil Didownload!",
            color: 0x00ff00,
            timestamp: new Date().toISOString(),
            footer: {
              text: interaction.user.username,
              icon_url: interaction.user.displayAvatarURL(),
            },
            thumbnail: { url: config.media.images.success },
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
