import { GoogleGenerativeAI } from "@google/generative-ai";
import { AttachmentBuilder, Colors, Message, EmbedBuilder } from "discord.js";
import { replyEmbed, animatedEmojiToUrl, getMedia } from "../../../utils/Utils";
import { config } from "../../../config";
import { MessageCommand } from "../../../utils/types";

const MODEL_NAME = "gemini-2.0-flash-exp-image-generation";
const GEMINI_ICON_URL =
  "https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/gemini-color.png";

async function streamGeminiResponse(
  message: Message<true>,
  prompt: string,
  imageParts: any[]
) {
  try {
    const genai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
    const model = genai.getGenerativeModel({
      model: MODEL_NAME,
      generationConfig: { responseModalities: ["Text", "Image"] },
    });

    const reply = (await replyEmbed(message, {
      title: "Sending prompt request...",
      description: `**${prompt}**`,
      color: Colors.Yellow,
      thumbnail: {
        url: animatedEmojiToUrl(config.media.emojis.discord_loading),
      },
      footer: { text: `${MODEL_NAME}`, icon_url: GEMINI_ICON_URL },
    })) as Message<true>;

    let responseText = "";
    let firstChunk = true;
    const startTime = Date.now();

    const stream = await model.generateContentStream([prompt, ...imageParts]);

    for await (const chunk of stream.stream) {
      const parts = chunk.candidates?.[0]?.content.parts;
      if (!parts) continue;

      const response = parts[0];
      if (!response) continue;

      if (response.text) {
        responseText += response.text;
      }

      if (response.inlineData) {
        const imageBuffer = Buffer.from(response.inlineData.data, "base64");
        const attachment = new AttachmentBuilder(imageBuffer, {
          name: `${prompt.replaceAll(" ", "_")}_.png`,
        });

        const embed = new EmbedBuilder()
          .setDescription(responseText == "" ? null : responseText)
          .setColor(Colors.Yellow)
          .setFooter({
            text: `${MODEL_NAME.split("-")
              .map((word) => word[0].toUpperCase() + word.slice(1))
              .join(" ")} | ${((Date.now() - startTime) / 1000).toFixed(
              1
            )} secs`,
            iconURL: GEMINI_ICON_URL,
          })
          .setTimestamp(new Date())
          .setImage(`attachment://${prompt.replaceAll(" ", "_")}.png`);

        if (firstChunk) {
          await reply.edit({ embeds: [embed], files: [attachment] });
          firstChunk = false;
        } else {
          await message.channel.send({ embeds: [embed], files: [attachment] });
        }
        responseText = "";
      }
    }

    const doneEmbed = new EmbedBuilder()
      .setDescription("Done")
      .setColor(Colors.Green)
      .setThumbnail(animatedEmojiToUrl(config.media.emojis.yeap))
      .setFooter({
        text: `${MODEL_NAME} | ${((Date.now() - startTime) / 1000).toFixed(
          1
        )} secs`,
        iconURL: GEMINI_ICON_URL,
      })
      .setTimestamp(new Date());

    await message.reply({ embeds: [doneEmbed] });
  } catch (error: any) {
    console.log("Gemini API Error:", error);
    const errorEmbed = new EmbedBuilder()
      .setColor(Colors.Red)
      .setTitle("Gemini API Error")
      .setDescription(
        `An error occurred while processing your request.\n\`\`\`${error.message}\`\`\``
      )
      .setThumbnail(animatedEmojiToUrl(config.media.emojis.nope))
      .setFooter({ text: `Gemini Error`, iconURL: GEMINI_ICON_URL })
      .setTimestamp(new Date());
    await message.channel.send({ embeds: [errorEmbed] });
  }
}

export = {
  name: "ask",
  description:
    "Ask a question to the AI, support multi modal, and support generate images",
  usage: "ask <prompt>",
  async execute(message, args) {
    const prompt = args.join(" ");
    if (!prompt) {
      await message.reply("Please provide a prompt");
      return;
    }

    try {
      const imageParts = await getMedia(message);
      await streamGeminiResponse(message, prompt, imageParts);
    } catch (error: any) {
      console.log("Error getting media:", error);
      const errorEmbed = new EmbedBuilder()
        .setColor(Colors.Red)
        .setTitle("Media Processing Error")
        .setDescription(
          `An error occurred while processing the media.\n\`\`\`${error.message}\`\`\``
        )
        .setFooter({ text: `Media Error`, iconURL: GEMINI_ICON_URL })
        .setTimestamp(new Date());
      await message.channel.send({ embeds: [errorEmbed] });
    }
  },
} as MessageCommand;
