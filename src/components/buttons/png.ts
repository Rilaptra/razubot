import { AttachmentBuilder } from "discord.js";
import { config } from "../../config";
import type { ButtonComponent } from "../../utils/types";
import { animatedEmojiToUrl, loggerBot, replyEmbed } from "../../utils/Utils";

const button: ButtonComponent = {
  customId: "png",
  execute: async (interaction) => {
    const rumus = interaction.customId.slice(
      interaction.customId.indexOf(":") + 1,
    );
    if (!rumus || !interaction.customId.includes(":")) {
      return replyEmbed(interaction, {
        title: "Format customId tidak valid",
        description: "CustomId harus berformat 'png:<latex_rumus>'",
        type: "error",
        ephemeral: true,
      });
    }

    await interaction.deferReply();

    try {
      const res = await fetch(
        `https://latex.codecogs.com/png.image?\\huge\\dpi{300}\\bg{white}${encodeURIComponent(rumus)}`,
        { signal: AbortSignal.timeout(15_000) },
      );

      if (!res.ok) {
        return replyEmbed(interaction, {
          title: "Rumus tidak ditemukan atau error pada server codecogs",
          type: "error",
          editReply: true,
        });
      }

      const buffer = Buffer.from(await res.arrayBuffer());
      const attachment = new AttachmentBuilder(buffer, { name: "math.png" });

      await interaction.editReply({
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
        files: [attachment],
      });
    } catch (error) {
      loggerBot(`Error fetching LaTeX PNG: ${error}`, true);
      await replyEmbed(interaction, {
        title: "Terjadi Kesalahan",
        description: "Gagal memproses rumus LaTeX atau server tidak merespon.",
        type: "error",
        editReply: true,
      });
    }
  },
};

export default button;
