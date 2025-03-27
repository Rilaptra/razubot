import { GoogleGenerativeAI, Part } from "@google/generative-ai";
import {
  AttachmentBuilder,
  Colors,
  Message,
  EmbedBuilder,
  InteractionResponse,
  APIEmbed,
} from "discord.js";
import {
  replyEmbed,
  animatedEmojiToUrl,
  getMedia,
  loggerBot,
  GeminiAI,
} from "../../../utils/Utils";
import { config } from "../../../config";
import { MessageCommand } from "../../../utils/types";

/**
 * Formats a Gemini model name string for display (e.g., "gemini-pro" -> "Gemini Pro").
 * @param modelName The model name string.
 * @returns The formatted model name.
 */
function formatModelName(modelName: string): string {
  return modelName
    .split("-")
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * Sends an error embed message to the channel.
 * @param message The original Discord message.
 * @param title The title of the error.
 * @param error The error object or message.
 */
async function sendErrorEmbed(
  message: Message<true>,
  title: string,
  error: any
) {
  loggerBot(
    `Error in 'ask' command: ${title} - ${error?.message || error}`,
    true
  );
  await replyEmbed(message, {
    title: title,
    description: `An error occurred while processing your request.\n\`\`\`${
      error?.message || "Unknown error"
    }\`\`\``,
    type: "error",
    footer: { text: `Gemini Error`, icon_url: GeminiAI.icon_url },
    onlySend: true, // Send as a new message instead of replying to avoid pinging
  });
}

/**
 * Streams the response from the Gemini AI model, handling text and images.
 * @param message The original Discord message.
 * @param prompt The user's prompt.
 * @param imageParts Array of image parts for multimodal input.
 */
async function streamGeminiResponse(
  message: Message<true>,
  prompt: string,
  imageParts: Part[]
): Promise<void> {
  const modelName = GeminiAI.model.image_gen_exp; // Using the specific model for this command
  const formattedModelName = formatModelName(modelName);

  let replyMessage: Message<true> | InteractionResponse | APIEmbed | void =
    undefined;
  let firstChunk = true;
  let responseText = "";
  const startTime = Date.now();

  try {
    // Send initial "thinking" embed
    replyMessage = (await replyEmbed(message, {
      title: "Sending prompt request...",
      description: `**${prompt}**`,
      color: Colors.Yellow,
      thumbnail: {
        url: animatedEmojiToUrl(config.media.emojis.discord_loading),
      },
      footer: {
        text: formattedModelName,
        icon_url: GeminiAI.icon_url,
      },
    })) as Message<true>; // Assert type assuming replyEmbed returns a Message here

    const genai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
    const model = genai.getGenerativeModel({
      model: modelName,
      // Explicitly request image generation capability if needed by the model
      generationConfig: { responseModalities: ["Text", "Image"] },
    });

    const stream = await model.generateContentStream([prompt, ...imageParts]);

    for await (const chunk of stream.stream) {
      // Check for safety ratings or blocks if necessary
      // if (chunk.candidates?.[0]?.finishReason === "SAFETY") {
      //   await sendErrorEmbed(message, "Content Moderation Error", { message: "Response blocked due to safety concerns." });
      //   if (replyMessage instanceof Message && !firstChunk) { // Edit initial if nothing else sent
      //      // Optionally edit the initial message to show the error
      //   }
      //   return;
      // }

      const parts = chunk.candidates?.[0]?.content?.parts;
      if (!parts) continue;

      for (const part of parts) {
        if (part.text) {
          responseText += part.text;
        }

        if (part.inlineData) {
          const imageBuffer = Buffer.from(part.inlineData.data, "base64");
          const imageName = `gemini_image_${Date.now()}.png`;
          const attachment = new AttachmentBuilder(imageBuffer, {
            name: imageName,
          });

          const embed = new EmbedBuilder()
            .setColor(Colors.Green) // Use a success color for image generation
            .setDescription(responseText.trim() || null) // Show accumulated text or nothing
            .setImage(`attachment://${imageName}`)
            .setFooter({
              text: `${formattedModelName} | ${(
                (Date.now() - startTime) /
                1000
              ).toFixed(1)} secs`,
              iconURL: GeminiAI.icon_url,
            })
            .setTimestamp(Date.now());

          if (firstChunk && replyMessage instanceof Message) {
            await replyMessage.edit({
              content: "", // Clear initial content
              embeds: [embed],
              files: [attachment],
            });
            firstChunk = false;
          } else {
            // Send as a new message if not the first chunk or if initial reply failed
            await message.channel.send({
              embeds: [embed],
              files: [attachment],
            });
          }
          responseText = ""; // Reset text after sending an image embed
        }
      }
    }

    // Send any remaining text after the stream finishes
    if (responseText.trim()) {
      const embed = new EmbedBuilder()
        .setColor(Colors.Blue) // Default color for text-only response
        .setDescription(responseText.trim())
        .setFooter({
          text: `${formattedModelName} | ${(
            (Date.now() - startTime) /
            1000
          ).toFixed(1)} secs`,
          iconURL: GeminiAI.icon_url,
        })
        .setTimestamp(Date.now());

      if (firstChunk && replyMessage instanceof Message) {
        // If only text was received, edit the initial message
        await replyMessage.edit({
          content: "",
          embeds: [embed],
          files: [], // Ensure no lingering files
        });
      } else {
        // Otherwise, send the remaining text as a new message
        await message.channel.send({ embeds: [embed] });
      }
    } else if (firstChunk && replyMessage instanceof Message) {
      // Handle cases where the stream finishes with no content at all
      await replyMessage.edit({
        content: "",
        embeds: [
          new EmbedBuilder()
            .setColor(Colors.Orange)
            .setTitle("No Response")
            .setDescription(
              "The AI did not generate a response for this prompt."
            )
            .setFooter({
              text: formattedModelName,
              iconURL: GeminiAI.icon_url,
            })
            .setTimestamp(Date.now()),
        ],
        files: [],
      });
    }
  } catch (error: any) {
    await sendErrorEmbed(message, "Gemini API Error", error);
    // Optionally try to edit the initial message to show the error if it exists
    if (
      replyMessage instanceof Message &&
      firstChunk /* only edit if nothing else was successfully sent*/
    ) {
      try {
        await replyMessage.edit({
          content: "",
          embeds: [
            new EmbedBuilder()
              .setColor(Colors.Red)
              .setTitle("Gemini API Error")
              .setDescription(
                `An error occurred.\n\`\`\`${
                  error.message || "Unknown error"
                }\`\`\``
              )
              .setThumbnail(animatedEmojiToUrl(config.media.emojis.nope))
              .setFooter({ text: `Gemini Error`, iconURL: GeminiAI.icon_url })
              .setTimestamp(Date.now()),
          ],
          files: [],
        });
      } catch (editError) {
        loggerBot(
          `Failed to edit initial message with error: ${editError}`,
          true
        );
      }
    }
  }
}

const command: MessageCommand = {
  name: "ask",
  description:
    "Ask Gemini AI. Supports text prompts, image attachments (or replies to messages with images), and image generation.",
  usage: "ask <prompt> (attach image or reply to image message)",
  category: "member", // Assuming it's a general member command
  async execute(message, args) {
    const prompt = args.join(" ");
    if (!prompt) {
      await replyEmbed(message, {
        title: "Missing Prompt",
        description: `Please provide a prompt after the command.\nUsage: \`${config.prefix}${this.usage}\``,
        type: "error",
      });
      return;
    }

    let imageParts: Part[] = [];
    try {
      imageParts = await getMedia(message);
    } catch (error: any) {
      await sendErrorEmbed(message, "Media Processing Error", error);
      return; // Stop execution if media processing fails
    }

    // Initiate the streaming response
    await streamGeminiResponse(message, prompt, imageParts);
  },
};

export = command;
