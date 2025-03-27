import {
  ContextMenuCommandBuilder,
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder,
  APIEmbed,
  Colors,
  MessageContextMenuCommandInteraction,
  Attachment,
  Embed,
} from "discord.js";
import { ContextMessageCommand } from "../../../../utils/types";
import { config } from "../../../../config";
import { loggerBot } from "../../../../utils/Utils";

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

// Main Command Logic
export = {
  data: new ContextMenuCommandBuilder()
    .setName("Edit Image")
    .setType(3)
    .setIntegrationTypes(0, 1)
    .setContexts(0, 1, 2),

  async execute(interaction, _client) {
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
      }
    });

    collector.on("end", () => {
      initialMessage.edit({ components: [] }).catch((error) => {
        loggerBot(`Error editing message: ${error}`, true); // Log the error from .catch
      });
    });
  },
} as ContextMessageCommand;
