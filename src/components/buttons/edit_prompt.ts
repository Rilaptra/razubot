import {
  ActionRowBuilder,
  AttachmentBuilder,
  ButtonBuilder,
  ButtonStyle,
  Colors,
  MessageFlags,
} from "discord.js";
import { config } from "../../config";
import { editImage, GeminiAI } from "../../services/gemini";
import type { ButtonComponent } from "../../utils/types";
import { createEditImageModal, loggerBot } from "../../utils/Utils";

const button: ButtonComponent = {
  customId: "edit_prompt",
  execute: async (interaction) => {
    const modal = createEditImageModal();
    await interaction.showModal(modal);

    try {
      const modalSubmit = await interaction.awaitModalSubmit({
        time: 300_000,
        filter: (m) =>
          m.customId === "edit_image_modal" &&
          m.user.id === interaction.user.id,
      });

      await modalSubmit.deferReply();
      const selectedImage =
        interaction.message.embeds?.[0]?.image?.url ||
        interaction.message.attachments.first()?.url;
      if (!selectedImage) {
        await modalSubmit.editReply({
          content: "No image found in this message.",
        });
        return;
      }

      const prompt = modalSubmit.fields.getTextInputValue("image_prompt");
      const generated = await editImage(selectedImage, prompt);

      if (!generated) {
        await modalSubmit.editReply({
          content: `Failed to generate image with prompt: "${prompt}"`,
        });
        return;
      }

      const safeName =
        (prompt.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 40) || "edited") +
        ".png";
      const imageAttachment = new AttachmentBuilder(
        Buffer.from(generated.data, "base64"),
        { name: safeName },
      );

      await modalSubmit.editReply({
        content: `> Image generated with prompt: "${prompt}"`,
        embeds: [
          {
            color: Colors.Yellow,
            image: { url: `attachment://${safeName}` },
            footer: {
              text: GeminiAI.model.image,
              icon_url: GeminiAI.icon_url,
            },
            author: {
              name: interaction.user.username,
              icon_url: interaction.user.displayAvatarURL(),
            },
            timestamp: new Date().toISOString(),
            title: "Edited Image",
          },
        ],
        files: [imageAttachment],
        components: [
          new ActionRowBuilder<ButtonBuilder>().addComponents(
            new ButtonBuilder()
              .setCustomId("edit_prompt")
              .setStyle(ButtonStyle.Primary)
              .setLabel("Edit")
              .setEmoji(config.media.emojis.edit),
          ),
        ],
      });
    } catch (error) {
      loggerBot(`Modal submit error: ${error}`, true);
      await interaction
        .followUp({
          content: "An error occurred or the prompt modal timed out.",
          flags: MessageFlags.Ephemeral,
        })
        .catch(() => {});
    }
  },
};

export default button;
