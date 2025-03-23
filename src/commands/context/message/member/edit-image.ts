import {
  ContextMenuCommandBuilder,
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder,
  APIEmbed,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  Colors,
  MessageContextMenuCommandInteraction,
  Attachment,
  Embed,
  AttachmentBuilder,
} from "discord.js";
import { ContextMessageCommand } from "../../../../utils/types";
import { config } from "../../../../config";
import axios from "axios";
import { GoogleGenerativeAI, InlineDataPart } from "@google/generative-ai";
import { loggerBot } from "../../../../utils/Utils";

// Constants and Configuration
const MODEL_NAME = "gemini-2.0-flash-exp-image-generation";
const GEMINI_ICON_URL =
  "https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/gemini-color.png";

// Helper Functions

/**
 * Extracts image URLs from message attachments and embeds.
 */
const extractImageUrls = (
  attachments: Map<string, Attachment>,
  embeds: Embed[]
): string[] => {
  const imageUrls: string[] = [];

  for (const [, attachment] of attachments) {
    if (attachment.contentType?.startsWith("image/")) {
      imageUrls.push(attachment.url);
    }
  }

  for (const embed of embeds) {
    if (embed.image?.url) imageUrls.push(embed.image.url);
    if (embed.thumbnail?.url) imageUrls.push(embed.thumbnail.url);
  }

  return imageUrls;
};

/**
 * Creates an embed for displaying an image.
 */
const createImageEmbed = (
  imageUrl: string,
  page: number,
  totalImages: number,
  interaction: MessageContextMenuCommandInteraction
): APIEmbed => ({
  image: { url: imageUrl },
  timestamp: new Date().toISOString(),
  title: `Image ${page + 1} of ${totalImages}`,
  color: Colors.Blurple,
  footer: {
    text: interaction.user.username,
    icon_url: interaction.user.displayAvatarURL(),
  },
});

/**
 * Creates navigation buttons for cycling through images.
 */
const createNavigationButtons = (
  currentPage: number,
  totalImages: number
): ActionRowBuilder<ButtonBuilder> => {
  const prevButton = new ButtonBuilder()
    .setCustomId("prev")
    .setStyle(ButtonStyle.Secondary)
    .setLabel("Previous")
    .setEmoji(config.media.emojis.arrow_kiri)
    .setDisabled(currentPage === 0);

  const nextButton = new ButtonBuilder()
    .setCustomId("next")
    .setStyle(ButtonStyle.Secondary)
    .setLabel("Next")
    .setEmoji(config.media.emojis.arrow_kanan)
    .setDisabled(currentPage === totalImages - 1);

  const promptButton = new ButtonBuilder()
    .setCustomId("edit_prompt")
    .setStyle(ButtonStyle.Primary)
    .setLabel("Edit")
    .setEmoji(config.media.emojis.edit);

  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    prevButton,
    nextButton,
    promptButton
  );
};

/**
 * Creates a modal for editing the image prompt.
 */
const createEditImageModal = (): ModalBuilder => {
  const modal = new ModalBuilder()
    .setCustomId("edit_image_modal")
    .setTitle("Edit Image Prompt");

  const promptInput = new TextInputBuilder()
    .setCustomId("image_prompt")
    .setLabel("Enter your prompt")
    .setStyle(TextInputStyle.Paragraph)
    .setPlaceholder("A majestic unicorn in a field of rainbows")
    .setRequired(true);

  return modal.addComponents(
    new ActionRowBuilder<TextInputBuilder>().addComponents(promptInput)
  );
};

/**
 * Generates an image using the Gemini API.
 */
async function generateImage(
  imageUrl: string,
  prompt: string
): Promise<InlineDataPart["inlineData"] | null> {
  try {
    const { data } = await axios.get(imageUrl, { responseType: "arraybuffer" });
    const imageBuffer = Buffer.from(data, "base64"); // No need for 'base64' here, just consume the buffer

    const inputData: InlineDataPart = {
      inlineData: {
        data: imageBuffer.toString("base64"),
        mimeType: "image/png", //  You might want to dynamically determine the mime type
      },
    };

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!); // Added '!' to assert non-null
    const model = genAI.getGenerativeModel({
      model: MODEL_NAME,
      generationConfig: { responseModalities: ["Image", "Text"] }, //Consider if you really need both modalities
    });

    const { response } = await model.generateContent([
      `You're the best ai image editor. Just respond with the edited image. Please edit this image with this prompt: ${prompt}`,
      inputData,
    ]);

    // Simplified candidate and part checking
    const imagePart = response.candidates?.[0]?.content.parts.find(
      (part) => part.inlineData
    );
    if (!imagePart?.inlineData) {
      loggerBot("No inline image data found in the Gemini response.", true);
      return null;
    }

    return imagePart.inlineData;
  } catch (error) {
    loggerBot(`Error generating image: ${error}`, true); // More specific error logging
    return null; // Consistent return type
  }
}

/**
 * Creates an embed for the edited image.
 */
const createEditedImageEmbed = (): APIEmbed => ({
  timestamp: new Date().toISOString(),
  title: `Edited Image`,
  color: Colors.Aqua,
  footer: {
    text: MODEL_NAME.split("-")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" "),
    icon_url: GEMINI_ICON_URL,
  },
});

// Main Command Logic
export = {
  data: new ContextMenuCommandBuilder()
    .setName("Edit Image")
    .setType(3)
    .setIntegrationTypes(0, 1)
    .setContexts(0, 1, 2),

  async execute(
    interaction: MessageContextMenuCommandInteraction,
    client: any
  ) {
    // Added type for 'client' if possible
    const { embeds, attachments } = interaction.targetMessage;
    const images = extractImageUrls(attachments, embeds);

    if (images.length === 0) {
      return interaction.reply({
        content: "No images found in this message.",
        ephemeral: true,
      });
    }

    let currentPage = 0;

    const generateEmbedData = (page: number) => ({
      embeds: [
        createImageEmbed(images[page], page, images.length, interaction),
      ],
      components: [createNavigationButtons(page, images.length)],
    });

    const initialMessage = await interaction.reply({
      ...generateEmbedData(currentPage),
      ephemeral: true,
      fetchReply: true,
    });

    const collector = initialMessage.createMessageComponentCollector({
      filter: (i) =>
        ["prev", "next", "edit_prompt"].includes(i.customId) &&
        i.user.id === interaction.user.id,
      time: 60000,
    });

    collector.on("collect", async (i) => {
      if (i.customId === "next") {
        currentPage = (currentPage + 1) % images.length;
        await i.update(generateEmbedData(currentPage));
      } else if (i.customId === "prev") {
        currentPage = (currentPage - 1 + images.length) % images.length;
        await i.update(generateEmbedData(currentPage));
      } else if (i.customId === "edit_prompt") {
        const modal = createEditImageModal();
        await i.showModal(modal);

        try {
          const modalSubmit = await i.awaitModalSubmit({
            time: 300000,
            filter: (mInter) =>
              mInter.customId === "edit_image_modal" &&
              mInter.user.id === interaction.user.id,
          });

          await modalSubmit.deferReply({ ephemeral: true }); // Await the deferral
          const selectedImage = images[currentPage];
          const prompt = modalSubmit.fields.getTextInputValue("image_prompt");

          const generatedImageData = await generateImage(selectedImage, prompt);

          if (!generatedImageData) {
            return modalSubmit.editReply({
              //Consistent return
              content: `Failed to generate image with prompt: "${prompt}"`,
            });
          }

          const imageAttachment = new AttachmentBuilder(
            Buffer.from(generatedImageData.data, "base64"),
            { name: `${prompt}.png` }
          );

          await modalSubmit.editReply({
            content: `Image generated with prompt: "${prompt}"`,
            embeds: [createEditedImageEmbed()],
            files: [imageAttachment],
          });
        } catch (error) {
          loggerBot(`Modal submit error: ${error}`, true); // More specific error
          await i.followUp({
            content: "An error occurred while processing your request.",
            ephemeral: true,
          }); //Give user feedback
        }
      }
    });

    collector.on("end", () => {
      initialMessage.edit({ components: [] }).catch((error) => {
        loggerBot(`Error editing message: ${error}`, true); // Log the error from .catch
      });
    });
  },
} as ContextMessageCommand;
