import { MessageCommand } from "../../../utils/types";
import { GoogleGenerativeAI, InlineDataPart } from "@google/generative-ai";
import axios from "axios";
import {
  ActionRowBuilder,
  APIEmbed,
  ButtonBuilder,
  ButtonStyle,
  Colors,
  EmbedBuilder,
  Message,
  MessageComponentInteraction,
} from "discord.js";
import { animatedEmojiToUrl, replyEmbed } from "../../../utils/Utils";
import { readFileSync } from "fs";
import { config } from "../../../config";

const chunkText = (text: string, chunkSize: number): string[] => {
  return text.match(/[\s\S]{1,4096}/g) || [];
};

const generateEmbedPage = (
  chunks: string[],
  pageIndex: number,
  totalPages: number,
  totalTokens: number | undefined
): EmbedBuilder => {
  const embed = new EmbedBuilder()
    .setDescription(chunks[pageIndex])
    .setColor(Colors.Green)
    .setFooter({
      text: `Gemini-2.0-Flash Exp ${
        totalPages > 1 ? `(${pageIndex + 1}/${totalPages})` : ""
      } ${totalTokens ? `| ${totalTokens} tokens` : ""}`,
      iconURL:
        "https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/gemini-color.png",
    });
  return embed;
};

const sendPaginatedResponse = async (
  message: Message<true>,
  responseText: string,
  totalTokens: number | undefined,
  processingReply: Message<true>
) => {
  const chunks = chunkText(responseText, 4096);
  if (chunks.length === 0) {
    return processingReply.edit({
      embeds: [
        (await replyEmbed(processingReply, {
          title: "Error",
          description: "Respon AI kosong.",
          color: Colors.Yellow,
          footer: {
            text: "Gemini-2.0-Flash Exp",
            icon_url: animatedEmojiToUrl(config.media.emojis.discord_loading),
          },
          onlyEmbed: true,
        })) as APIEmbed,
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
      .setDisabled(totalPages <= 1)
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

export = {
  name: "ai",
  description: "tanya sama Gemini-2.0-Flash Exp",
  usage: "ai <teks>",
  async execute(message, args, client) {
    if (args.length === 0)
      return message.reply("Harap masukkan teks yang ingin dijawab!");

    if (!process.env.GEMINI_API_KEY) return message.reply("API key not found!");
    const processingReply = (await replyEmbed(message, {
      title: "Memproses permintaan AI...",
      color: 0xffff00,
      thumbnail: {
        url: animatedEmojiToUrl(config.media.emojis.discord_loading),
      },
      footer: {
        text: "Gemini-2.0-Flash Exp",
        icon_url:
          "https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/gemini-color.png",
      },
    })) as Message<true>;

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.0-flash-exp",
      systemInstruction: readFileSync("./src/utils/instruction.md", "utf-8"),
    });

    const prompt = args.join(" ");
    const imageParts = await getMedia(message);
    try {
      const result = await model.generateContent([prompt, ...imageParts]);
      let responseText = result.response.text();
      const totalTokens = result.response.usageMetadata?.totalTokenCount;

      if (!responseText) {
        if (processingReply) await processingReply.delete();
        return replyEmbed(message, {
          title: "Error",
          description: "Tidak menerima respon AI.",
          color: Colors.Yellow,
          footer: {
            text: "Gemini-2.0-Flash Exp",
            icon_url: animatedEmojiToUrl(config.media.emojis.discord_loading),
          },
          editReply: true,
        });
      }

      if (responseText.length <= 4096) {
        processingReply.edit({
          embeds: [
            (await replyEmbed(processingReply, {
              title: "",
              description: responseText,
              color: Colors.Green,
              footer: {
                text: `Gemini-2.0-Flash Exp | ${totalTokens} tokens`,
                icon_url:
                  "https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/gemini-color.png",
              },
              onlyEmbed: true,
            })) as APIEmbed,
          ],
        });
      } else {
        sendPaginatedResponse(
          message,
          responseText,
          totalTokens,
          processingReply
        );
      }
    } catch (error: any) {
      console.error("Error during AI request:", error);
      replyEmbed(processingReply, {
        title: "Error",
        description: "Terjadi kesalahan saat memproses permintaan AI.",
        color: 0xff0000,
        footer: {
          text: "Gemini-2.0-Flash Exp",
          icon_url:
            "https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/gemini-color.png",
        },
        editReply: true,
      });
    }
  },
} as MessageCommand;

async function getMedia(message: Message<true>): Promise<InlineDataPart[]> {
  if (message.attachments.size === 0) return [];
  const mediaParts: InlineDataPart[] = [];
  for (const attachment of message.attachments.values()) {
    try {
      const response = await axios.get(attachment.url, {
        responseType: "arraybuffer",
      });
      const buffer = Buffer.from(response.data);
      const mimeType = attachment.contentType || "application/octet-stream";

      mediaParts.push({
        inlineData: {
          data: buffer.toString("base64"),
          mimeType: mimeType,
        },
      });
    } catch (error) {
      console.error("Error fetching attachment:", error);
    }
  }
  return mediaParts;
}
