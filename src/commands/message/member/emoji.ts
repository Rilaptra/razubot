import { config } from "../../../config";
import { MessageCommand } from "../../../utils/types";
import { replyEmbed } from "../../../utils/Utils";

export = {
  name: "emoji",
  usage: "emoji",
  async execute(message, args, client) {
    await message.guild.emojis.fetch();
    if (args.length === 0) {
      // list of all emoji in the server separated by animated and not animated
      const animatedEmojis = message.guild.emojis.cache
        .filter((emoji) => emoji.animated)
        .sort((a, b) => a.name!.localeCompare(b.name!));
      const staticEmojis = message.guild.emojis.cache
        .filter((emoji) => !emoji.animated)
        .sort((a, b) => a.name!.localeCompare(b.name!));

      const animatedFields = animatedEmojis.map((emoji) => ({
        name: emoji.name || emoji.id,
        value: `${emoji}`,
        inline: true, // Added inline to display emojis in a grid
      }));

      const staticFields = staticEmojis.map((emoji) => ({
        name: emoji.name || emoji.id,
        value: `${emoji}`,
        inline: true, // Added inline to display emojis in a grid
      }));
      if (animatedFields.length > 0) {
        replyEmbed(message, {
          title: "Static Emojis",
          fields: staticFields,
          color: 0x00ff00,
        });
      }

      if (staticFields.length > 0) {
        replyEmbed(message, {
          title: "Animated Emojis",
          fields: animatedFields,
          onlySend: true,
          color: 0x00ff00,
        });
      }

      if (animatedFields.length === 0 && staticFields.length === 0) {
        return replyEmbed(message, {
          title: "Emoji List",
          description: "No emojis found in this server.",
          type: "error",
        });
      }
      return; // Added return to prevent further code execution in this condition
    }

    // ex: .emoji <a:emojiName:emojiID> or .emoji emojiID or .emoji emojiName
    let emoji = null;
    const emojiRegex = /<(?:a)?:[a-zA-Z0-9_]+:(\d+)>/;
    const regexMatch = args[0].match(emojiRegex);

    if (regexMatch) {
      emoji = message.guild.emojis.cache.get(regexMatch[1]);
    }
    if (!emoji) {
      emoji = message.guild.emojis.cache.get(args[0]);
    }

    if (!emoji) {
      emoji = message.guild.emojis.cache.find((e) => e.name === args[0]);
    }

    if (!emoji)
      return replyEmbed(message, {
        title: `Emoji not found`,
        description: `emoji : ${config.media.emojis.nope}`,
        type: "error",
      });

    if (!args[1]) {
      // display the details of the emoji
      return replyEmbed(message, {
        title: `Emoji details`,
        fields: [
          {
            name: "Name",
            value: `${emoji.name || emoji.id}`,
            inline: true,
          },
          {
            name: "ID",
            value: `${emoji.id}`,
            inline: true,
          },
          {
            name: "Animated",
            value: `${emoji.animated ? "Yes" : "No"}`,
            inline: true,
          },
          {
            name: "URL",
            value: `${emoji.url}`,
            inline: true,
          },
          {
            name: "Created At",
            value: `<t:${Math.floor(emoji.createdTimestamp / 1000)}:F>`,
            inline: true,
          },
          {
            name: "Created By",
            value: `${emoji.author}`,
            inline: true,
          },
        ],
        thumbnail: {
          url: emoji.url,
        },
        color: 0xffc800,
      });
    }

    // rename the emoji to args[1]
    try {
      await emoji.setName(args[1]);
      replyEmbed(message, {
        title: "Emoji renamed successfully",
        description: `Renamed ${emoji.name} to ${args[1]}`,
        type: "success",
      });
    } catch (error) {
      console.log(error);
      replyEmbed(message, {
        title: "Failed to rename emoji",
        type: "error",
      });
    }
  },
} as MessageCommand;
