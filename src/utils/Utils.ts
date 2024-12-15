import {
  EmbedBuilder,
  Colors,
  Message,
  ChatInputCommandInteraction,
  APIEmbedField,
  APIEmbedFooter,
} from "discord.js";
import { ErrorResponse } from "./types";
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

export function createErrorEmbed(error: ErrorResponse): EmbedBuilder {
  return new EmbedBuilder()
    .setColor(Colors.Red)
    .setTitle("Error")
    .setDescription(error.message)
    .setFooter({ text: `Error Code: ${error.code}` });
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

interface ReplyEmbedOptions {
  title: string;
  description?: string;
  type?: "success" | "error";
  fields?: APIEmbedField[];
  thumbnail?: { url: string };
  footer?: APIEmbedFooter | "client" | "user";
  url?: string;
  color?: number;
}

export async function replyEmbed(
  interaction: Message | ChatInputCommandInteraction,
  {
    title,
    description,
    color,
    type,
    fields,
    thumbnail,
    footer,
    url,
  }: ReplyEmbedOptions
) {
  const embed = {
    title,
    description,
    color: color ?? (type === "success" ? 0x00ff00 : 0xff0000),
    footer:
      footer === "user"
        ? interaction instanceof ChatInputCommandInteraction
          ? {
              text: `Requested by ${interaction.user.tag}`,
              icon_url: interaction.user.displayAvatarURL(),
            }
          : {
              text: interaction.author.username,
              icon_url: interaction.author.displayAvatarURL(),
            }
        : footer === "client"
        ? {
            text: interaction.client.user?.username || "",
            icon_url: interaction.client.user?.displayAvatarURL(),
          }
        : footer,
    thumbnail:
      thumbnail ??
      (type === "error"
        ? { url: config.media.images.error }
        : { url: config.media.images.success }),
    fields,
    timestamp: new Date().toISOString(),
    url,
  };

  return await interaction.reply({ embeds: [embed] });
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
