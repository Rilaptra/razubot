import {
  LabelBuilder,
  Message,
  MessageFlags,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  type APIEmbed,
  type APIEmbedAuthor,
  type APIEmbedField,
  type APIEmbedFooter,
  type APIEmbedImage,
  type APIEmbedThumbnail,
  type BaseInteraction,
  type Guild,
  type GuildMember,
  type GuildTextBasedChannel,
  type InteractionResponse,
} from "discord.js";
import { config } from "../config";

const RESET = "\x1b[0m";
const BOLD = "\x1b[1m";

export const ansi = {
  green: Bun.color("#4ade80", "ansi") ?? "\x1b[92m",
  yellow: Bun.color("#facc15", "ansi") ?? "\x1b[93m",
  red: Bun.color("#f87171", "ansi") ?? "\x1b[91m",
  cyan: Bun.color("#22d3ee", "ansi") ?? "\x1b[96m",
  magenta: Bun.color("#e879f9", "ansi") ?? "\x1b[95m",
  white: Bun.color("#f8fafc", "ansi") ?? "\x1b[97m",
  bgRed: "\x1b[101m",
  bgGreen: "\x1b[102m",
  reset: RESET,
  bold: BOLD,
} as const;

export function formatDate(date: Date): string {
  return date.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

export function parseArgs(content: string): string[] {
  return content.slice(config.prefix.length).trim().split(/\s+/);
}

export function truncate(str: string, length: number): string {
  return str.length > length ? `${str.substring(0, length)}...` : str;
}

export function parseDurationMs(input: string): number | null {
  const match = input.trim().match(/^(\d+)(s|m|h|d)?$/i);
  if (!match) return null;
  const value = Number.parseInt(match[1], 10);
  const unit = (match[2] || "s").toLowerCase();
  const multipliers: Record<string, number> = {
    s: 1_000,
    m: 60_000,
    h: 3_600_000,
    d: 86_400_000,
  };
  return value * (multipliers[unit] ?? 1_000);
}

export async function resolveGuildMember(
  message: Message<true>,
  arg?: string,
): Promise<GuildMember | undefined> {
  const mentioned = message.mentions.members?.first();
  if (mentioned) return mentioned;
  if (!arg) return undefined;
  const id = arg.replace(/[<@!>]/g, "");
  if (!/^\d{17,20}$/.test(id)) return undefined;
  return (
    message.guild.members.cache.get(id) ??
    (await message.guild.members.fetch(id).catch(() => undefined))
  );
}

export async function sendAdminLog(guild: Guild, text: string): Promise<void> {
  const logChannel = guild.channels.cache.find(
    (ch) => ch.name === "admin-logs" && ch.isTextBased(),
  ) as GuildTextBasedChannel | undefined;
  if (!logChannel) return;
  await logChannel.send(text).catch(() => {});
}

export function loggerBot(message: unknown, isError = false): void {
  const text = typeof message === "string" ? message : String(message);
  const ts = `${ansi.green}[${formatDate(new Date())}]${RESET}`;
  const label = isError
    ? `${ansi.bgRed}${BOLD} ERROR ${RESET}`
    : `${ansi.bgGreen}${BOLD} INFO ${RESET}`;
  const body = isError
    ? `${ansi.red}${text}${RESET}`
    : `${ansi.yellow}${text}${RESET}`;

  console.log(`${ts} ${label} ${body}`);
}

export function createEditImageModal(): ModalBuilder {
  const promptInput = new TextInputBuilder()
    .setCustomId("image_prompt")
    .setStyle(TextInputStyle.Paragraph)
    .setPlaceholder("A majestic unicorn in a field of rainbows")
    .setRequired(true);

  const label = new LabelBuilder()
    .setLabel("Enter your prompt")
    .setTextInputComponent(promptInput);

  return new ModalBuilder()
    .setCustomId("edit_image_modal")
    .setTitle("Edit Image Prompt")
    .addLabelComponents(label);
}

type EmbedType = "success" | "error" | undefined;
type FooterType = "user" | "client" | APIEmbedFooter | undefined;

export interface ReplyEmbedOptions {
  title: string;
  description?: string;
  followUp?: boolean;
  onlySend?: boolean;
  onlyEmbed?: boolean;
  ephemeral?: boolean;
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

export function buildEmbed(
  baseType: Message | BaseInteraction,
  options: ReplyEmbedOptions,
): APIEmbed {
  const {
    title,
    description,
    image,
    author,
    color,
    type,
    fields,
    thumbnail,
    footer,
    url,
  } = options;

  return {
    title: title || undefined,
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
}

export async function replyEmbed(
  baseType: Message | BaseInteraction,
  options: ReplyEmbedOptions,
): Promise<Message | InteractionResponse | APIEmbed | void> {
  const {
    followUp = false,
    onlySend = false,
    editReply = false,
    onlyEmbed = false,
    ephemeral = false,
  } = options;

  const embed = buildEmbed(baseType, options);

  if (onlyEmbed) {
    return embed;
  }

  try {
    if (onlySend && baseType.channel && "send" in baseType.channel) {
      return await baseType.channel.send({ embeds: [embed] });
    }

    if (baseType instanceof Message) {
      if (editReply && baseType.editable) {
        return await baseType.edit({ embeds: [embed] });
      }
      return await baseType.reply({ embeds: [embed] });
    }

    if (!baseType.isRepliable()) {
      loggerBot("Interaction does not support reply functionality", true);
      return;
    }

    const flags = ephemeral ? MessageFlags.Ephemeral : undefined;

    if (followUp) {
      return await baseType.followUp({
        embeds: [embed],
        flags: options.ephemeral === false ? undefined : MessageFlags.Ephemeral,
      });
    }

    if (editReply && (baseType.replied || baseType.deferred)) {
      return await baseType.editReply({ embeds: [embed] });
    }

    if (baseType.deferred && !baseType.replied) {
      return await baseType.editReply({ embeds: [embed] });
    }

    if (baseType.replied) {
      return await baseType.followUp({ embeds: [embed], flags });
    }

    return await baseType.reply({ embeds: [embed], flags });
  } catch (error) {
    loggerBot(`Failed to send embed reply: ${error}`, true);
    throw error;
  }
}

function getEmbedColor(color?: number, type?: string): number {
  if (color !== undefined) return color;
  if (type === "success") return 0x00ff00;
  if (type === "error") return 0xff0000;
  return config.embedColor;
}

function getFooterConfig(
  interaction: Message | BaseInteraction,
  footer?: "user" | "client" | APIEmbedFooter,
): APIEmbedFooter | undefined {
  if (footer === "user") {
    const username =
      interaction instanceof Message
        ? interaction.author.username
        : `Requested by ${interaction.user.username}`;
    const avatarURL =
      interaction instanceof Message
        ? interaction.author.displayAvatarURL()
        : interaction.user.displayAvatarURL();
    return { text: username, icon_url: avatarURL };
  }

  if (footer === "client") {
    return {
      text: interaction.client.user?.username || "",
      icon_url: interaction.client.user?.displayAvatarURL(),
    };
  }

  return footer;
}

function getDefaultThumbnail(type?: string): { url: string } | undefined {
  if (type === "error") {
    return { url: animatedEmojiToUrl(config.media.emojis.nope) };
  }
  if (type === "success") {
    return { url: animatedEmojiToUrl(config.media.emojis.yeap) };
  }
  return undefined;
}

export type EmojiData = {
  animated: boolean;
  name: string;
  id: string | undefined;
};

export function extractEmojiData(emojiOrEmojis: string): EmojiData | null {
  if (!emojiOrEmojis.startsWith("<")) return null;
  const [animated, name, id] = emojiOrEmojis.split(":");
  if (!name || !id) return null;
  return { animated: animated === "<a", name, id: id.slice(0, -1) };
}

export function animatedEmojiToUrl(emoji: string): string {
  const id = extractEmojiData(emoji)?.id;
  return `https://cdn.discordapp.com/emojis/${id}.gif?animated=true`;
}
