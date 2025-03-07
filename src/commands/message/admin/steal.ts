import { MessageCommand } from "../../../utils/types";
import {
  animatedEmojiToUrl,
  extractEmojiData,
  replyEmbed,
} from "../../../utils/Utils";
import axios from "axios";
import { config } from "../../../config";
import { Message } from "discord.js";

const isDiscordEmoji = (arg: string) =>
  arg.startsWith("<a:") || arg.startsWith("<:");
const isImageUrl = (arg: string) =>
  arg.startsWith("http://") || arg.startsWith("https://");

/**
 * Sanitizes an emoji name by removing any file extension, replacing any non-alphanumeric characters with underscores, and truncating to 32 characters.
 * @param {string} name - The emoji name to sanitize.
 * @returns {string} The sanitized emoji name.
 */
const sanitizeEmojiName = (name: string) => {
  let emojiName = name.split(".")[0] || "emoji";
  emojiName = emojiName.replace(/[^a-zA-Z0-9_]/g, "_");
  return emojiName.slice(0, 32);
};

const fetchEmojiBuffer = async (url: string) => {
  try {
    const response = await axios.get(url, { responseType: "arraybuffer" });
    if (response.status !== 200) {
      console.error(
        `Emoji fetch failed: ${response.status} ${response.statusText} for ${url}`
      );
      return null;
    }
    return Buffer.from(response.data, "binary");
  } catch (error) {
    console.error(`Emoji fetch error for ${url}:`, error);
    return null;
  }
};

const createEmoji = async (
  message: Message<true>,
  name: string,
  attachment: Buffer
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

export = {
  name: "steal",
  description: "Steal emoji from another server or using a direct image link",
  usage: "steal <emoji | image link | attachment> [new emoji name]...",
  async execute(message, args, client) {
    if (args.length === 0 && message.attachments.size === 0) {
      return replyEmbed(message, {
        title: "Please provide an emoji, image link, or attachment to steal",
        description: `emoji : ${config.media.emojis.nope}`,
        type: "error",
      });
    }

    const createdEmojis: any[] = [];
    const failedEmojis: string[] = [];
    const loadingEmojiUrl = animatedEmojiToUrl(
      config.media.emojis.discord_loading
    );

    const reply = (await replyEmbed(message, {
      title: "Stealing emojis...",
      thumbnail: { url: loadingEmojiUrl },
    })) as Message<true>;

    const itemsToSteal: string[] = [...args];
    message.attachments.forEach((attachment) => {
      if (attachment.url) {
        itemsToSteal.push(attachment.url);
      }
    });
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
                pathname.lastIndexOf("/") + 1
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
} as MessageCommand;
