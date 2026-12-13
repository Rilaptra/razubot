import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  Colors,
  EmbedBuilder,
  type Message,
  type MessageComponentInteraction,
} from "discord.js";
import { config } from "../../../config";
import {
  fetchMediaParts,
  GeminiAI,
  generateText,
} from "../../../services/gemini";
import type { MessageCommand } from "../../../utils/types";
import {
  animatedEmojiToUrl,
  buildEmbed,
  loggerBot,
  replyEmbed,
} from "../../../utils/Utils";

const chunkText = (text: string, maxLen = 4000): string[] => {
  const chunks: string[] = [];
  let remaining = text;
  while (remaining.length > maxLen) {
    let splitAt = remaining.lastIndexOf("\n", maxLen);
    if (splitAt < maxLen * 0.5) splitAt = remaining.lastIndexOf(" ", maxLen);
    if (splitAt <= 0) splitAt = maxLen;
    chunks.push(remaining.slice(0, splitAt).trimEnd());
    remaining = remaining.slice(splitAt).trimStart();
  }
  if (remaining.length > 0) chunks.push(remaining);
  return chunks;
};

const generateEmbedPage = (
  chunks: string[],
  pageIndex: number,
  totalPages: number,
  totalTokens: number | undefined,
): EmbedBuilder =>
  new EmbedBuilder()
    .setDescription(chunks[pageIndex])
    .setColor(Colors.Green)
    .setFooter({
      text: `${GeminiAI.model.chat}${totalPages > 1 ? ` (${pageIndex + 1}/${totalPages})` : ""}${totalTokens ? ` | ${totalTokens} tokens` : ""}`,
      iconURL: GeminiAI.icon_url,
    });

const sendPaginatedResponse = async (
  message: Message<true>,
  responseText: string,
  totalTokens: number | undefined,
  processingReply: Message<true>,
) => {
  const chunks = chunkText(responseText, 4000);
  if (chunks.length === 0) {
    return processingReply.edit({
      embeds: [
        buildEmbed(processingReply, {
          title: "Error",
          description: "Respon AI kosong.",
          color: Colors.Yellow,
          footer: { text: GeminiAI.model.chat, icon_url: GeminiAI.icon_url },
        }),
      ],
    });
  }

  let currentPage = 0;
  const totalPages = chunks.length;

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId("prev")
      .setStyle(ButtonStyle.Secondary)
      .setEmoji(config.media.emojis.arrow_kiri)
      .setDisabled(true),
    new ButtonBuilder()
      .setCustomId("next")
      .setStyle(ButtonStyle.Secondary)
      .setEmoji(config.media.emojis.arrow_kanan)
      .setDisabled(totalPages <= 1),
  );

  const embedMessage = await processingReply.edit({
    embeds: [generateEmbedPage(chunks, currentPage, totalPages, totalTokens)],
    components: totalPages > 1 ? [row] : [],
  });

  if (!embedMessage) return;

  if (totalPages > 1) {
    const collector = embedMessage.createMessageComponentCollector({
      filter: (i: MessageComponentInteraction) =>
        (i.customId === "prev" || i.customId === "next") &&
        i.user.id === message.author.id,
      time: 5 * 60000,
    });

    collector.on("collect", async (i) => {
      if (i.customId === "prev" && currentPage > 0) {
        currentPage--;
      } else if (i.customId === "next" && currentPage < totalPages - 1) {
        currentPage++;
      }

      row.components[0].setDisabled(currentPage === 0);
      row.components[1].setDisabled(currentPage === totalPages - 1);

      await i.update({
        embeds: [
          generateEmbedPage(chunks, currentPage, totalPages, totalTokens),
        ],
        components: [row],
      });
    });

    collector.on("end", () => {
      if (!embedMessage.editable) return;
      embedMessage.edit({ components: [] }).catch(() => {});
    });
  }
};

const command: MessageCommand = {
  name: "ai",
  description: "Tanya sama Gemini AI",
  usage: "ai <teks>",
  async execute(message, args) {
    if (args.length === 0) {
      return message.reply("Harap masukkan teks yang ingin dijawab!");
    }

    if (!Bun.env.GEMINI_API_KEY) return message.reply("API key not found!");

    const processingReply = (await replyEmbed(message, {
      title: "Memproses permintaan AI...",
      color: 0xffff00,
      thumbnail: {
        url: animatedEmojiToUrl(config.media.emojis.discord_loading),
      },
      footer: { text: GeminiAI.model.chat, icon_url: GeminiAI.icon_url },
    })) as Message<true>;

    const prompt = args.join(" ");
    const mediaParts = await fetchMediaParts(message);

    try {
      const { text: responseText, totalTokens } = await generateText(
        prompt,
        mediaParts,
        { useDefaultInstruction: true },
      );

      if (!responseText) {
        return replyEmbed(processingReply, {
          title: "Error",
          description: "Tidak menerima respon AI.",
          color: Colors.Yellow,
          footer: { text: GeminiAI.model.chat, icon_url: GeminiAI.icon_url },
          editReply: true,
        });
      }

      if (responseText.length <= 4000) {
        await processingReply.edit({
          embeds: [
            buildEmbed(processingReply, {
              title: "",
              description: responseText,
              color: Colors.Green,
              footer: {
                text: `${GeminiAI.model.chat}${totalTokens ? ` | ${totalTokens} tokens` : ""}`,
                icon_url: GeminiAI.icon_url,
              },
            }),
          ],
        });
      } else {
        await sendPaginatedResponse(
          message,
          responseText,
          totalTokens,
          processingReply,
        );
      }
    } catch (error) {
      loggerBot(`Error during AI request: ${error}`, true);
      await replyEmbed(processingReply, {
        title: "Error",
        description: "Terjadi kesalahan saat memproses permintaan AI.",
        color: 0xff0000,
        footer: { text: GeminiAI.model.chat, icon_url: GeminiAI.icon_url },
        editReply: true,
      });
    }
  },
};

export default command;
