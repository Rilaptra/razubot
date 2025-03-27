import {
  ActionRowBuilder,
  AttachmentBuilder,
  ButtonBuilder,
  ButtonStyle,
  Colors,
} from "discord.js";
import { ButtonComponent } from "../../utils/types";
import {
  createEditImageModal,
  GeminiAI,
  generateEditImage,
  loggerBot,
} from "../../utils/Utils";
import { config } from "../../config";

export = {
  customId: "edit_prompt",
  execute: async (interaction, _client) => {
    const modal = createEditImageModal();
    await interaction.showModal(modal);

    try {
      const modalSubmit = await interaction.awaitModalSubmit({
        time: 300000,
        filter: (mInter: { customId: string; user: { id: string } }) =>
          mInter.customId === "edit_image_modal" &&
          mInter.user.id === interaction.user.id,
      });

      await modalSubmit.deferReply(); // Await the deferral
      const selectedImage =
        interaction.message.embeds?.[0].image?.url ||
        interaction.message.attachments.first()?.url;
      if (!selectedImage) {
        modalSubmit.editReply({
          content: "No image found in this message.",
        });
        return;
      }
      const prompt = modalSubmit.fields.getTextInputValue("image_prompt");

      const generatedImageData = await generateEditImage(selectedImage, prompt);

      if (!generatedImageData) {
        modalSubmit.editReply({
          //Consistent return
          content: `Failed to generate image with prompt: "${prompt}"`,
        });
        return;
      }

      const imageAttachment = new AttachmentBuilder(
        Buffer.from(generatedImageData.data, "base64"),
        { name: `${prompt}.png` }
      );

      await modalSubmit.editReply({
        content: `> Image generated with prompt: "${prompt}"`,
        embeds: [
          {
            color: Colors.Yellow,
            image: {
              url: `attachment://${imageAttachment.name}`,
            },
            footer: {
              text: `${GeminiAI.model.image_gen_exp
                .split("-")
                .map((s) => s[0].toUpperCase() + s.slice(1))
                .join(" ")}`,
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
              .setEmoji(config.media.emojis.edit)
          ),
        ],
      });
    } catch (error) {
      loggerBot(`Modal submit error: ${error}`, true); // More specific error
      await interaction.followUp({
        content: "An error occurred while processing your request.",
        ephemeral: true,
      }); //Give user feedback
    }
  },
} as ButtonComponent;
