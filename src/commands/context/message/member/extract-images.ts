import {
  APIEmbed,
  AttachmentBuilder,
  ContextMenuCommandBuilder,
  Message,
} from "discord.js";
import { ContextMessageCommand } from "../../../../utils/types";
import { replyEmbed, loggerBot } from "../../../../utils/Utils";
import axios from "axios";

async function linkContainImage(urls: string[]): Promise<string[]> {
  const imageUrls = [];
  for (const url of urls) {
    try {
      const response = await fetch(url, { method: "HEAD" });
      const contentType = response.headers.get("content-type");
      if (contentType && contentType.startsWith("image/")) {
        imageUrls.push(url);
      }
    } catch (error) {
      loggerBot(`Error checking URL ${url}: ${error}`, true);
    }
  }
  return imageUrls;
}

export = {
  data: new ContextMenuCommandBuilder()
    .setName("Extract Images")
    .setType(3)
    .setContexts([0, 1, 2])
    .setIntegrationTypes([0, 1]),
  execute: async (interaction, client) => {
    const { attachments, embeds } = interaction.targetMessage;
    const imageUrls = [];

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

    if (imageUrls.length === 0) {
      return replyEmbed(interaction, {
        title: "No images found in this message.",
        type: "error",
      });
    }

    const downloadedImages = await Promise.all(
      imageUrls.map(async (url) => {
        try {
          const response = await axios.get(url, {
            responseType: "arraybuffer",
          });
          const fileName = url.split("/").pop() || "image.jpg";
          return { fileName, data: Buffer.from(response.data) };
        } catch (error) {
          loggerBot(`Error downloading image ${url}: ${error}`, true);
          return null;
        }
      })
    );

    await interaction.reply({
      embeds: [
        (await replyEmbed(interaction, {
          title: "Here all the extracted images",
          fields: imageUrls
            .filter((img) => img !== null)
            .map((img, index) => ({
              name: `Image ${index + 1}`,
              value: `${img}`,
            })),
          onlyEmbed: true,
          type: "success",
          footer: "user",
        })) as APIEmbed,
      ],
      files: downloadedImages
        .filter((img) => img !== null)
        .map((img) => new AttachmentBuilder(img.data, { name: img.fileName })),
    });
  },
} as ContextMessageCommand;
