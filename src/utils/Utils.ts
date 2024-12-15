import {
  Message,
  APIEmbedField,
  APIEmbedFooter,
  BaseInteraction,
  EmbedFooterOptions,
  EmbedField,
  APIEmbedThumbnail,
  CacheType,
  CommandInteraction,
  ButtonInteraction,
  ModalSubmitInteraction,
  AutocompleteInteraction,
  InteractionResponse,
  APIEmbed,
  APIEmbedImage,
  APIEmbedAuthor,
  MessageEditOptions,
} from "discord.js";
import { config } from "../config";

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

export function loggerBot(
  message: any,
  isError = false,
  customColor?: number
): void {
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
}

// Helper function to check if an interaction is a CommandInteraction or ButtonInteraction
function isFollowUpInteraction(
  interaction: BaseInteraction<CacheType>
): interaction is CommandInteraction | ButtonInteraction {
  return interaction.isCommand() || interaction.isButton();
}
function isReplyInteraction(
  interaction: BaseInteraction<CacheType>
): interaction is
  | CommandInteraction
  | ButtonInteraction
  | ModalSubmitInteraction {
  return (
    interaction.isCommand() ||
    interaction.isButton() ||
    interaction.isModalSubmit()
  );
}

type EmbedType = "success" | "error" | undefined;
type FooterType = "user" | "client" | APIEmbedFooter | undefined;
interface ReplyEmbedOptions {
  title: string;
  description?: string;
  followUp?: boolean;
  onlySend?: boolean;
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
export async function replyEmbed(
  interaction: Message | BaseInteraction,
  {
    title,
    description,
    image,
    author,
    followUp,
    onlySend,
    color,
    type,
    fields,
    thumbnail,
    footer,
    url,
    editReply,
  }: ReplyEmbedOptions
): Promise<Message | InteractionResponse | void> {
  if (onlySend && followUp) {
    throw new Error("Cannot use both onlySend and followUp");
  }

  const embedColor =
    color ??
    (type === "success" ? 0x00ff00 : type === "error" ? 0xff0000 : 0x0099ff);

  let embedFooter: APIEmbedFooter | undefined;

  if (footer === "user") {
    embedFooter = {
      text:
        interaction instanceof Message
          ? interaction.author.username
          : `Requested by ${interaction.user.tag}`,
      icon_url:
        interaction instanceof Message
          ? interaction.author.displayAvatarURL()
          : interaction.user.displayAvatarURL(),
    };
  } else if (footer === "client") {
    embedFooter = {
      text: interaction.client.user?.username || "",
      icon_url: interaction.client.user?.displayAvatarURL(),
    };
  } else {
    embedFooter = footer;
  }

  const embedThumbnail =
    thumbnail ??
    (type === "error"
      ? { url: config.media.images.error }
      : { url: config.media.images.success });

  const embed: APIEmbed = {
    title,
    description,
    color: embedColor,
    footer: embedFooter,
    thumbnail: embedThumbnail,
    fields,
    timestamp: new Date().toISOString(),
    url,
    image,
    author,
  };
  if (onlySend && interaction.channel && "send" in interaction.channel) {
    return interaction.channel.send({ embeds: [embed] });
  } else if (interaction instanceof Message) {
    return await interaction.reply({ embeds: [embed] });
  } else if (followUp && isFollowUpInteraction(interaction)) {
    return await interaction.followUp({
      embeds: [embed],
      ephemeral: true,
    });
  } else if (
    editReply &&
    isReplyInteraction(interaction) &&
    interaction.replied
  ) {
    return await interaction.editReply({
      embeds: [embed],
    });
  } else if (isReplyInteraction(interaction)) {
    return await interaction.reply({ embeds: [embed] });
  } else {
    throw new Error("Interaction does not have a reply function");
  }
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
