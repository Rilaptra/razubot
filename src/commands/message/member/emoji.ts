import { APIEmbedField, Collection, GuildEmoji, Message } from "discord.js";
import { config } from "../../../config";
import { MessageCommand } from "../../../utils/types";
import { replyEmbed } from "../../../utils/Utils";

const chunkFields = (fields: APIEmbedField[], chunkSize: number) => {
  const chunks = [];
  for (let i = 0; i < fields.length; i += chunkSize) {
    chunks.push(fields.slice(i, i + chunkSize));
  }
  return chunks;
};

const createEmojiFields = (
  emojis: Collection<string, GuildEmoji>,
  animated: boolean
): APIEmbedField[] => {
  return emojis
    .filter((emoji) => emoji.animated === animated)
    .sort((a, b) => a.name!.localeCompare(b.name!))
    .map((emoji) => ({
      name: emoji.name || emoji.id,
      value: `${emoji}`,
      inline: true,
    }));
};

const sendEmojiList = async (
  message: Message<true>,
  emojiFields: APIEmbedField[],
  titlePrefix: string
) => {
  if (emojiFields.length === 0) {
    return replyEmbed(message, {
      title: `${titlePrefix} Emoji List`,
      description: "No emojis found in this category.",
      type: "error",
    });
  }

  const fieldChunks = chunkFields(emojiFields, 25);
  for (let i = 0; i < fieldChunks.length; i++) {
    replyEmbed(message, {
      title: `${titlePrefix} Emojis ${
        fieldChunks.length > 1 ? `(Part ${i + 1}/${fieldChunks.length})` : ""
      }`,
      fields: fieldChunks[i],
      color: 0x00ff00,
      ...(i > 0 ? { onlySend: true } : {}),
    });
  }
};

const displayEmojiDetails = async (
  message: Message<true>,
  emoji: GuildEmoji
) => {
  return replyEmbed(message, {
    title: `Emoji details`,
    fields: [
      { name: "Name", value: `${emoji.name || emoji.id}`, inline: true },
      { name: "ID", value: `${emoji.id}`, inline: true },
      {
        name: "Animated",
        value: `${
          emoji.animated
            ? `Yes ${config.media.emojis.yes}`
            : `No ${config.media.emojis.no}`
        }`,
        inline: true,
      },
      { name: "URL", value: `${emoji.url}`, inline: true },
      {
        name: "Created At",
        value: `<t:${Math.floor(emoji.createdTimestamp / 1000)}:F>`,
        inline: true,
      },
      { name: "Created By", value: `${emoji.author}`, inline: true },
      {
        name: "Text Format",
        value: `\`<${emoji.animated ? "a" : ""}:${emoji.name}:${emoji.id}>\``,
        inline: true,
      },
    ],
    thumbnail: { url: emoji.url },
    color: 0xffc800,
  });
};

export = {
  name: "emoji",
  description: "Get information about emoji/s or to change its name",
  usage: "emoji [emoji/name/id] [new name](admin only)",

  async execute(message, args, client) {
    await message.guild.emojis.fetch();

    if (args.length === 0) {
      const animatedEmojiFields = createEmojiFields(
        message.guild.emojis.cache,
        true
      );
      const staticEmojiFields = createEmojiFields(
        message.guild.emojis.cache,
        false
      );

      await sendEmojiList(message, staticEmojiFields, "Static");
      await sendEmojiList(message, animatedEmojiFields, "Animated");
      return;
    }

    const emojiRegex = /<(?:a)?:[a-zA-Z0-9_]+:(\d+)>/;
    let emoji = null;

    const regexMatch = args[0].match(emojiRegex);
    if (regexMatch) {
      emoji = message.guild.emojis.cache.get(regexMatch[1]);
    }

    if (!emoji) {
      emoji =
        message.guild.emojis.cache.get(args[0]) ||
        message.guild.emojis.cache.find((e) => e.name === args[0]);
    }

    if (!emoji) {
      return replyEmbed(message, {
        title: `Emoji not found`,
        description: `emoji : ${config.media.emojis.nope}`,
        type: "error",
      });
    }

    if (args.length === 1) {
      return displayEmojiDetails(message, emoji);
    }

    if (!message.member!.permissions.has("Administrator"))
      return replyEmbed(message, {
        title: "You don't have permission to rename this emoji",
        type: "error",
      });

    try {
      await emoji.setName(args[1]);
      replyEmbed(message, {
        title: "Emoji renamed successfully",
        description: `Renamed ${emoji.name} to ${args[1]}`,
        type: "success",
      });
    } catch (error) {
      console.error(error);
      replyEmbed(message, {
        title: "Failed to rename emoji",
        type: "error",
      });
    }
  },
} as MessageCommand;
