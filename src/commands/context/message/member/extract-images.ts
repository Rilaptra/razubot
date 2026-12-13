import { AttachmentBuilder, ContextMenuCommandBuilder } from "discord.js";
import type { ContextMessageCommand } from "../../../../utils/types";
import { buildEmbed, loggerBot, replyEmbed } from "../../../../utils/Utils";

const MAX_FILES = 10;
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

async function linkContainImage(urls: string[]): Promise<string[]> {
  const imageUrls: string[] = [];
  for (const url of urls.slice(0, MAX_FILES)) {
    try {
      const response = await fetch(url, {
        method: "HEAD",
        signal: AbortSignal.timeout(5_000),
      });
      const contentType = response.headers.get("content-type");
      if (contentType?.startsWith("image/")) {
        imageUrls.push(url);
      }
    } catch (error) {
      loggerBot(`Error checking URL ${url}: ${error}`, true);
    }
  }
  return imageUrls;
}

const command: ContextMessageCommand = {
  data: new ContextMenuCommandBuilder()
    .setName("Extract Images")
    .setType(3)
    .setContexts([0, 1, 2])
    .setIntegrationTypes([0, 1]),
  execute: async (interaction) => {
    await interaction.deferReply();
    const { attachments, embeds } = interaction.targetMessage;
    const imageUrls: string[] = [];

    // Extract from attachments
    for (const [, attachment] of attachments) {
      if (attachment.contentType?.startsWith("image/")) {
        imageUrls.push(attachment.url);
      }
    }

    // Extract from message content
    const content = interaction.targetMessage.content;
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const urls = content.match(urlRegex);

    if (urls) imageUrls.push(...(await linkContainImage(urls)));

    // Extract from embeds (supports image URLs in embeds)
    for (const embed of embeds) {
      if (embed.image) imageUrls.push(embed.image.url);
      if (embed.thumbnail) imageUrls.push(embed.thumbnail.url);
      if (embed.description) {
        const urls = embed.description.match(/https?:\/\/[^\s]+/g);
        if (urls) imageUrls.push(...(await linkContainImage(urls)));
      }
      if (embed.fields) {
        for (const field of embed.fields) {
          if (field.value) {
            const urls = field.value.match(/https?:\/\/[^\s]+/g);
            if (urls) imageUrls.push(...(await linkContainImage(urls)));
          }
          if (field.name) {
            const urls = field.name.match(/https?:\/\/[^\s]+/g);
            if (urls) imageUrls.push(...(await linkContainImage(urls)));
          }
        }
      }
    }

    const uniqueUrls = [...new Set(imageUrls)].slice(0, MAX_FILES);
    if (uniqueUrls.length === 0) {
      await replyEmbed(interaction, {
        title: "No images found in this message.",
        type: "error",
        editReply: true,
      });
      return;
    }

    const downloadedImages = await Promise.all(
      uniqueUrls.map(async (url, idx) => {
        try {
          const response = await fetch(url, {
            signal: AbortSignal.timeout(10_000),
          });
          if (!response.ok) return null;
          const bytes = await response.arrayBuffer();
          if (bytes.byteLength > MAX_IMAGE_BYTES) return null;
          const pathname = new URL(url).pathname;
          const rawName = pathname.split("/").pop() || `image_${idx + 1}.png`;
          const fileName = rawName
            .replace(/[^a-zA-Z0-9._-]/g, "_")
            .slice(0, 60);
          return { fileName, data: Buffer.from(bytes) };
        } catch (error) {
          loggerBot(`Error downloading image ${url}: ${error}`, true);
          return null;
        }
      }),
    );

    await interaction.editReply({
      embeds: [
        buildEmbed(interaction, {
          title: "Here are all extracted images",
          fields: uniqueUrls.map((img, index) => ({
            name: `Image ${index + 1}`,
            value: img,
          })),
          type: "success",
          footer: "user",
        }),
      ],
      files: downloadedImages.flatMap((img) =>
        img ? [new AttachmentBuilder(img.data, { name: img.fileName })] : [],
      ),
    });
  },
};

export default command;
