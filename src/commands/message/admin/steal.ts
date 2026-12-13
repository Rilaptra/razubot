import type { GuildEmoji, Message } from "discord.js";
import { config } from "../../../config";
import type { MessageCommand } from "../../../utils/types";
import {
  animatedEmojiToUrl,
  extractEmojiData,
  loggerBot,
  replyEmbed,
} from "../../../utils/Utils";

const MAX_EMOJI_BYTES = 2 * 1024 * 1024;
const MAX_BATCH = 10;

const isDiscordEmoji = (arg: string) =>
  arg.startsWith("<a:") || arg.startsWith("<:");
const isImageUrl = (arg: string) =>
  arg.startsWith("http://") || arg.startsWith("https://");

const sanitizeEmojiName = (name: string) => {
  let emojiName = name.split(".")[0] || "emoji";
  emojiName = emojiName.replace(/[^a-zA-Z0-9_]/g, "_");
  return emojiName.slice(0, 32) || "emoji";
};

const fetchEmojiBuffer = async (url: string): Promise<Buffer | null> => {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
    if (!response.ok) return null;
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength > MAX_EMOJI_BYTES) return null;
    return Buffer.from(bytes);
  } catch (error) {
    loggerBot(`Emoji fetch error for ${url}: ${error}`, true);
    return null;
  }
};

const createEmoji = async (
  message: Message<true>,
  name: string,
  attachment: Buffer,
) => {
  try {
    return await message.guild?.emojis.create({ name, attachment });
  } catch (error) {
    console.error(`Emoji creation error for ${name}:`, error);
    return null;
  }
};

const stealDiscordEmoji = async (message: Message<true>, emojiArg: string) => {
  const emojiData = extractEmojiData(emojiArg);
  if (!emojiData) return null;

  const baseURL = `https://cdn.discordapp.com/emojis/${emojiData.id}`;
  const animatedURL = `${baseURL}.gif?animated=true`;
  const staticURL = `${baseURL}.png`;

  const urls = emojiData.animated ? [animatedURL, staticURL] : [staticURL];

  for (const url of urls) {
    const buffer = await fetchEmojiBuffer(url);
    if (buffer) {
      const createdEmoji = await createEmoji(message, emojiData.name, buffer);
      if (createdEmoji) return createdEmoji;
    }
  }
  return null;
};

const stealUrlEmoji = async (message: Message<true>, url: string) => {
  try {
    const urlObject = new URL(url);
    const pathname = urlObject.pathname;
    const filename = pathname.substring(pathname.lastIndexOf("/") + 1);
    const emojiName = sanitizeEmojiName(filename);

    const buffer = await fetchEmojiBuffer(url);
    if (buffer) {
      return await createEmoji(message, emojiName, buffer);
    }
  } catch (error) {
    console.error(`Error stealing from URL ${url}:`, error);
  }
  return null;
};

const command: MessageCommand = {
  name: "steal",
  description: "Steal emoji from another server or using a direct image link",
  usage: "steal <emoji | image link | attachment> ...",
  async execute(message, args) {
    if (args.length === 0 && message.attachments.size === 0) {
      return replyEmbed(message, {
        title: "Please provide an emoji, image link, or attachment to steal",
        description: `emoji : ${config.media.emojis.nope}`,
        type: "error",
      });
    }

    const createdEmojis: GuildEmoji[] = [];
    const failedEmojis: string[] = [];
    const loadingEmojiUrl = animatedEmojiToUrl(
      config.media.emojis.discord_loading,
    );

    const reply = (await replyEmbed(message, {
      title: "Stealing emojis...",
      thumbnail: { url: loadingEmojiUrl },
    })) as Message<true>;

    const itemsToSteal: string[] = [...args];
    for (const attachment of message.attachments.values()) {
      if (attachment.url) itemsToSteal.push(attachment.url);
    }
    itemsToSteal.splice(MAX_BATCH);
    for (let i = 0; i < itemsToSteal.length; i++) {
      const item = itemsToSteal[i];
      await replyEmbed(reply, {
        title: "Stealing emojis...",
        thumbnail: { url: loadingEmojiUrl },
        editReply: true,
        description: `Stealing... ${i + 1}/${itemsToSteal.length}`,
      });

      let createdEmoji = null;
      if (isDiscordEmoji(item)) {
        createdEmoji = await stealDiscordEmoji(message, item);
      } else if (isImageUrl(item)) {
        createdEmoji = await stealUrlEmoji(message, item);
      }

      if (createdEmoji) {
        createdEmojis.push(createdEmoji);
      } else {
        failedEmojis.push(item);
      }
    }

    reply.delete().catch(console.log);

    const successReply = (await replyEmbed(message, {
      title: `Stolen ${createdEmojis.length} emojis`,
      fields: createdEmojis.map((emoji) => ({
        name: emoji.name || "Unknown",
        value: `${emoji}`,
        inline: true,
      })),
      type: "success",
    })) as Message<true>;

    if (failedEmojis.length > 0) {
      replyEmbed(successReply, {
        title: "Failed to steal",
        description: `Failed to steal ${failedEmojis.length} emojis`,
        fields: failedEmojis.map((emoji) => {
          let emojiName = "Unknown";
          if (isDiscordEmoji(emoji)) {
            emojiName = extractEmojiData(emoji)?.name || "Unknown";
          } else if (isImageUrl(emoji)) {
            try {
              const urlObject = new URL(emoji);
              const pathname = urlObject.pathname;
              const filename = pathname.substring(
                pathname.lastIndexOf("/") + 1,
              );
              emojiName = sanitizeEmojiName(filename);
            } catch (error) {
              emojiName = emoji;
            }
          } else {
            emojiName = emoji;
          }

          return {
            name: emojiName,
            value: isDiscordEmoji(emoji) ? `\`${emoji}\`` : `\`${emoji}\``,
            inline: true,
          };
        }),
        type: "error",
        onlySend: true,
      });
    }
  },
};

export default command;
