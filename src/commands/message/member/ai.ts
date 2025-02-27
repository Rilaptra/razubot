import { MessageCommand } from "../../../utils/types";
import { GoogleGenerativeAI, InlineDataPart } from "@google/generative-ai";
import axios from "axios";
import { Message } from "discord.js";
import { replyEmbed } from "../../../utils/Utils";
import { readFileSync } from "fs";

export = {
  name: "ai",
  description: "tanya sama Gemini-2.0-Flash Exp",
  usage: "ai <teks>",
  async execute(message, args, client) {
    if (args.length === 0)
      return message.reply("Harap masukkan teks yang ingin dijawab!");

    if (!process.env.GEMINI_API_KEY) return message.reply("API key not found!");
    const processingReply = await replyEmbed(message, {
      title: "Memproses permintaan AI...",
      color: 0xffff00,
      footer: {
        text: "Gemini-2.0-Flash Exp",
        icon_url:
          "https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/gemini-color.png",
      },
    });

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
      if (processingReply) await processingReply.delete();
      if (!responseText) {
        return replyEmbed(message, {
          title: "Error",
          description: "Tidak menerima respon AI.",
          color: 0xff0000,
          footer: {
            text: "Gemini-2.0-Flash Exp",
            icon_url:
              "https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/gemini-color.png",
          },
          editReply: true,
        });
      }

      if (responseText.length <= 4096) {
        replyEmbed(message, {
          title: "",
          description: responseText,
          color: 0x00ff00,
          footer: {
            text: `Gemini-2.0-Flash Exp | ${result.response.usageMetadata?.totalTokenCount} tokens`,
            icon_url:
              "https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/gemini-color.png",
          },
          editReply: true,
        });
      } else {
        const chunks = responseText.match(/[\s\S]{1,4096}/g) || [];
        if (chunks.length > 0) {
          await replyEmbed(message, {
            title: "",
            description: chunks[0],
            color: 0x00ff00,
            footer: {
              text: `Gemini-2.0-Flash Exp (1/${chunks.length}) | ${result.response.usageMetadata?.totalTokenCount} tokens`,
              icon_url:
                "https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/gemini-color.png",
            },
            editReply: true,
          });
          for (let i = 1; i < chunks.length; i++) {
            await message.channel.send({
              embeds: [
                {
                  description: chunks[i],
                  color: 0x00ff00,
                  footer: {
                    text: `Gemini-2.0-Flash Exp (${i + 1}/${chunks.length}) | ${
                      result.response.usageMetadata?.totalTokenCount
                    } tokens`,
                    icon_url:
                      "https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/gemini-color.png",
                  },
                },
              ],
            });
          }
        } else {
          replyEmbed(message, {
            title: "Error",
            description: "Respon AI terlalu panjang dan tidak dapat dibagi.",
            color: 0xff0000,
            footer: {
              text: "Gemini-2.0-Flash Exp",
              icon_url:
                "https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/gemini-color.png",
            },
            editReply: true,
          });
        }
      }
    } catch (error: any) {
      if (processingReply) await processingReply.delete();

      console.error("Error during AI request:", error);
      replyEmbed(message, {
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
