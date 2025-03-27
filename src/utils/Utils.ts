import {
  Message,
  APIEmbedField,
  APIEmbedFooter,
  BaseInteraction,
  APIEmbedThumbnail,
  CommandInteraction,
  ButtonInteraction,
  ModalSubmitInteraction,
  InteractionResponse,
  APIEmbed,
  APIEmbedImage,
  APIEmbedAuthor,
  ActionRowBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
} from "discord.js";
import { config } from "../config";
import { GoogleGenerativeAI, InlineDataPart } from "@google/generative-ai";
import axios from "axios";

export const GeminiAI = {
  icon_url:
    "https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/gemini-color.png",
  model: {
    image_gen_exp: "gemini-2.0-flash-exp-image-generation",
    flash_exp: "gemini-2.0-flash-exp",
    pro_exp: "gemini-2.5-pro-exp-03-25",
    thinking: "gemini-2.0-flash-thinking-exp-01-21",
    flash: "gemini-2.0-flash",
  },
};

/**
 * Given a message, this function will recursively fetch all the attachments
 * from the message and its referenced message, convert them to inline data
 * parts, and return an array of these inline data parts.
 *
 * @param message The message to fetch attachments from
 * @returns An array of inline data parts
 */
export async function getMedia(
  message: Message<true>
): Promise<InlineDataPart[]> {
  if (message.attachments.size === 0) {
    if (message.reference) {
      if (!message.reference.messageId) return [];
      const msg = await message.channel.messages.fetch(
        message.reference.messageId
      );
      return getMedia(msg);
    }
  }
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

export function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function parseArgs(content: string): string[] {
  return content.slice(1).trim().split(/ +/);
}

export function truncate(str: string, length: number): string {
  return str.length > length ? `${str.substring(0, length)}...` : str;
}

export function toColorANSI(color: number): string {
  if (color >= 0 && color <= 7) {
    // Warna dasar
    return `\x1b[3${color}m`;
  } else if (color >= 8 && color <= 15) {
    // Warna cerah
    return `\x1b[9${color - 8}m`;
  } else if (color >= 16 && color <= 231) {
    // Warna 256
    return `\x1b[38;5;${color}m`;
  } else if (color >= 232 && color <= 255) {
    // Warna abu-abu dengan variasi
    return `\x1b[38;5;${color}m`;
  } else {
    throw new Error(`Warna tidak valid: ${color}`);
  }
}

export function colorizeTextTerminal(
  text: string,
  color: number,
  bold: boolean = false
): string {
  const ansiColor = toColorANSI(color);
  const boldCode = bold ? "\x1b[1m" : "";
  return ansiColor + boldCode + text + "\x1b[0m";
}

/**
 * Prints a message to the console with a timestamp and colored text
 * @param message the message to be logged
 * @param isError whether the message is an error or not
 * @param customColor the color to be used for the message, if not specified it defaults to yellow
 * @returns null
 */
export function loggerBot(message: any, isError = false, customColor?: number) {
  console.log(
    `[${colorizeTextTerminal(
      formatDate(new Date()),
      colorANSI.FG_BRIGHT_GREEN
    )}] ${
      isError
        ? colorizeTextTerminal(" ERROR ", bgColorANSI.BG_BRIGHT_RED, true)
        : colorizeTextTerminal(" INFO ", bgColorANSI.BG_BRIGHT_GREEN, true)
    } ${colorizeTextTerminal(
      message.toString(),
      isError
        ? colorANSI.FG_BRIGHT_RED
        : customColor || colorANSI.FG_BRIGHT_YELLOW
    )}`
  );
  return null;
}

/**
 * Creates a modal for editing an image prompt.
 *
 * @returns A ModalBuilder with a single action row containing a text input with
 * the custom ID "image_prompt" that is required and has a placeholder of "A
 * majestic unicorn in a field of rainbows".
 */
export function createEditImageModal(): ModalBuilder {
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
}

/**
 * Generates an edited image based on a prompt and image URL
 * @param imageUrl URL of the image to edit
 * @param prompt The prompt to use for generating the edited image
 * @returns The base64 encoded image data of the generated image, or null if there was an error
 */
export async function generateEditImage(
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
      model: GeminiAI.model.image_gen_exp,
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

type EmbedType = "success" | "error" | undefined;
type FooterType = "user" | "client" | APIEmbedFooter | undefined;

interface ReplyEmbedOptions {
  title: string;
  description?: string;
  followUp?: boolean;
  onlySend?: boolean;
  onlyEmbed?: boolean;
  color?: number;
  type?: EmbedType;
  fields?: APIEmbedField[];
  thumbnail?: APIEmbedThumbnail;
  footer?: FooterType;
  url?: string;
  image?: APIEmbedImage;
  author?: APIEmbedAuthor;
  editReply?: boolean;
}

/**
 * Reply to a Discord interaction with a formatted embed message.
 *
 * This function handles multiple interaction types and provides different reply strategies
 * based on the provided options.
 *
 * @param baseType - The interaction or message to reply to
 * @param options - Configuration options for the embed reply
 * @param options.title - The title of the embed
 * @param options.description - The main content of the embed
 * @param options.image - Image to display in the embed
 * @param options.author - Author information for the embed
 * @param options.fields - Array of field objects to include in the embed
 * @param options.thumbnail - Thumbnail image for the embed (defaults based on type)
 * @param options.footer - Footer configuration: "user" (shows requester info), "client" (shows bot info), or custom footer object
 * @param options.url - URL for the embed title to link to
 * @param options.color - Custom color for the embed (overrides type-based colors)
 * @param options.type - Predefined type ("success" = green, "error" = red, default = blue)
 * @param options.followUp - When true, sends as a follow-up message (only for applicable interactions)
 * @param options.editReply - When true, edits the original reply instead of sending a new one
 * @param options.onlySend - When true, sends a message to the channel without replying to the interaction
 * @param options.onlyEmbed - When true, returns the embed object instead of sending a message
 *
 * @returns Promise resolving to the sent message, interaction response, or void
 * @throws Error if incompatible options are provided or if interaction doesn't support reply
 */
export async function replyEmbed(
  baseType: Message | BaseInteraction,
  options: ReplyEmbedOptions
): Promise<Message | InteractionResponse | APIEmbed | void> {
  const {
    title,
    description,
    image,
    author,
    followUp = false,
    onlySend = false,
    color,
    type,
    fields,
    thumbnail,
    footer,
    url,
    editReply = false,
    onlyEmbed = false,
  } = options;

  // Validate options
  const exclusiveOptions = [onlyEmbed, editReply, onlySend, followUp].filter(
    (option) => option === true
  );

  if (exclusiveOptions.length > 1) {
    loggerBot(
      "Invalid Option: Only one of 'onlyEmbed', 'editReply', 'onlySend', or 'followUp' options can be true.",
      true
    );
  }

  // Build embed object
  const embed: APIEmbed = {
    title,
    description,
    color: getEmbedColor(color, type),
    footer: getFooterConfig(baseType, footer),
    thumbnail: thumbnail ?? getDefaultThumbnail(type),
    fields,
    timestamp: new Date().toISOString(),
    url,
    image,
    author,
  };

  if (onlyEmbed) {
    return embed;
  }

  // Handle different interaction types and reply strategies
  try {
    if (onlySend && baseType.channel && "send" in baseType.channel) {
      return baseType.channel.send({ embeds: [embed] });
    }

    if (baseType instanceof Message) {
      return await baseType.reply({ embeds: [embed] });
    }

    if (followUp && isFollowUpInteraction(baseType)) {
      return await baseType.followUp({
        embeds: [embed],
        ephemeral: true,
      });
    }

    if (editReply && isReplyInteraction(baseType) && baseType.replied) {
      return await baseType.editReply({
        embeds: [embed],
      });
    }

    if (isReplyInteraction(baseType)) {
      return await baseType.reply({ embeds: [embed] });
    }

    loggerBot("Interaction does not support reply functionality", true);
  } catch (error) {
    console.error("Failed to send embed reply:", error);
    throw error;
  }
}

/**
 * Determines the color to use for the embed based on provided color or type
 *
 * @param color - Optional custom color override
 * @param type - Optional preset type that determines color
 * @returns Number representing the color in hexadecimal
 */
function getEmbedColor(color?: number, type?: string): number {
  if (color !== undefined) return color;

  switch (type) {
    case "success":
      return 0x00ff00; // Green
    case "error":
      return 0xff0000; // Red
    default:
      return 0x0099ff; // Blue (default)
  }
}

/**
 * Creates appropriate footer configuration based on options
 *
 * @param interaction - The interaction object
 * @param footer - Footer option ("user", "client", or custom footer)
 * @returns Footer configuration object or undefined
 */
function getFooterConfig(
  interaction: Message | BaseInteraction,
  footer?: "user" | "client" | APIEmbedFooter
): APIEmbedFooter | undefined {
  if (footer === "user") {
    const username =
      interaction instanceof Message
        ? interaction.author.username
        : `Requested by ${interaction.user.tag}`;

    const avatarURL =
      interaction instanceof Message
        ? interaction.author.displayAvatarURL()
        : interaction.user.displayAvatarURL();

    return {
      text: username,
      icon_url: avatarURL,
    };
  }

  if (footer === "client") {
    return {
      text: interaction.client.user?.username || "",
      icon_url: interaction.client.user?.displayAvatarURL(),
    };
  }

  return footer;
}

/**
 * Gets the default thumbnail based on message type
 *
 * @param type - The type of message ("error", "success", or other)
 * @returns Thumbnail configuration object
 */
function getDefaultThumbnail(type?: string): { url: string } | undefined {
  if (type === "error") {
    return { url: animatedEmojiToUrl(config.media.emojis.nope) };
  }

  if (type === "success") {
    return { url: animatedEmojiToUrl(config.media.emojis.yeap) };
  }

  return undefined;
}

/**
 * Extracts data from a string in the format `<a:name:id>`
 * where `<a` is the animated indicator, `name` is the name of the
 * emoji, and `id` is the ID of the emoji.
 *
 * @param emojiOrEmojis - The string to extract data from
 * @returns An object with `animated`, `name`, and `id` properties, or
 *   `null` if the string is not in the correct format
 */
export function extractEmojiData(emojiOrEmojis: string): EmojiData | null {
  if (!emojiOrEmojis.startsWith("<")) return null;
  const [animated, name, id] = emojiOrEmojis.split(":");
  return { animated: animated === "<a", name, id: id?.slice(0, -1) };
}

type EmojiData = {
  animated: boolean;
  name: string;
  id: string | undefined;
};
export function animatedEmojiToUrl(emoji: string): string {
  return `https://cdn.discordapp.com/emojis/${
    extractEmojiData(emoji)?.id
  }.gif?animated=true`;
}
/**
 * Type guard to check if an interaction supports followUp
 */
function isFollowUpInteraction(
  interaction: BaseInteraction
): interaction is
  | CommandInteraction
  | ButtonInteraction
  | ModalSubmitInteraction {
  return (
    interaction instanceof CommandInteraction ||
    interaction instanceof ButtonInteraction ||
    interaction instanceof ModalSubmitInteraction
  );
}

/**
 * Type guard to check if an interaction supports reply/editReply
 */
function isReplyInteraction(
  interaction: BaseInteraction
): interaction is
  | CommandInteraction
  | ButtonInteraction
  | ModalSubmitInteraction {
  return (
    interaction instanceof CommandInteraction ||
    interaction instanceof ButtonInteraction ||
    interaction instanceof ModalSubmitInteraction
  );
}

export enum colorANSI {
  FG_BLACK = 0,
  FG_RED = 1,
  FG_GREEN = 2,
  FG_YELLOW = 3,
  FG_BLUE = 4,
  FG_MAGENTA = 5,
  FG_CYAN = 6,
  FG_WHITE = 7,
  FG_DARK_GREY = 8,
  FG_BRIGHT_RED = 9,
  FG_BRIGHT_GREEN = 10,
  FG_BRIGHT_YELLOW = 11,
  FG_BRIGHT_BLUE = 12,
  FG_BRIGHT_MAGENTA = 13,
  FG_BRIGHT_CYAN = 14,
  FG_BRIGHT_WHITE = 15,
}
export enum bgColorANSI {
  BG_BLACK = 40,
  BG_RED = 41,
  BG_GREEN = 42,
  BG_YELLOW = 43,
  BG_BLUE = 44,
  BG_MAGENTA = 45,
  BG_CYAN = 46,
  BG_WHITE = 47,
  BG_DARK_GREY = 100,
  BG_BRIGHT_RED = 101,
  BG_BRIGHT_GREEN = 102,
  BG_BRIGHT_YELLOW = 103,
  BG_BRIGHT_BLUE = 104,
  BG_BRIGHT_MAGENTA = 105,
  BG_BRIGHT_CYAN = 106,
  BG_BRIGHT_WHITE = 107,
}
