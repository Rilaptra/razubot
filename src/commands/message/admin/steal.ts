import { MessageCommand } from "../../../utils/types";
import { animatedEmojiToUrl, replyEmbed } from "../../../utils/Utils";
import axios from "axios";
import { config } from "../../../config";
import { Message } from "discord.js";

export = {
  name: "steal",
  description: "Steal emoji from another server or using a direct image link",
  usage: "steal <emoji | image link> [emoji | image link]...",
  async execute(message, args, client) {
    if (args.length === 0)
      return replyEmbed(message, {
        title: `Please provide an emoji or image link to steal`,
        description: `emoji : ${config.media.emojis.nope}`,
        type: "error",
      });

    const createdEmojis = [];
    const failedEmojis = [];
    const loadingEmojiUrl = animatedEmojiToUrl(
      config.media.emojis.discord_loading
    );

    const reply = (await replyEmbed(message, {
      title: "Stealing emojis...",
      thumbnail: {
        url: loadingEmojiUrl,
      },
    })) as Message<true>;

    for (const arg of args) {
      await replyEmbed(reply, {
        title: "Stealing emojis...",
        thumbnail: {
          url: loadingEmojiUrl,
        },
        editReply: true,
        description: `Stealing... ${args.indexOf(arg) + 1}/${arg.length}`,
      });
      if (arg.startsWith("<a:") || arg.startsWith("<:")) {
        const emoji = arg;
        const defEmoji = {
          textFormat: "<a:emojiName:emojiID>",
          url: "https://cdn.discordapp.com/emojis/emojiID.gif?animated=true",
        };
        const emojiData = {
          name: emoji.split(":")[1],
          id: emoji.split(":")[2].slice(0, -1),
        };
        try {
          const url = defEmoji.url.replace("emojiID", emojiData.id);
          const response = await axios.get(url, {
            responseType: "arraybuffer",
          });
          if (response.status !== 200) {
            console.log(
              `Emoji URL request failed for ${emoji}, trying to steal static emoji...`
            );
            continue;
          }
          const buffer = Buffer.from(response.data, "binary");
          const createdEmoji = await message.guild?.emojis.create({
            name: emojiData.name,
            attachment: buffer,
          });
          if (!createdEmoji) {
            console.log(`Failed to create emoji ${emoji}`);
            failedEmojis.push(emoji);
          }
          createdEmojis.push(createdEmoji);
        } catch (error) {
          console.error(`Error stealing emoji ${emoji}:`, error);
          try {
            const staticUrl = defEmoji.url
              .replace("emojiID", emojiData.id)
              .replace(".gif", ".png");
            const staticResponse = await axios.get(staticUrl, {
              responseType: "arraybuffer",
            });
            if (staticResponse.status === 200) {
              const buffer = Buffer.from(staticResponse.data, "binary");
              const createdEmoji = await message.guild?.emojis.create({
                name: emojiData.name,
                attachment: buffer,
              });
              if (!createdEmoji) failedEmojis.push(emoji);
              createdEmojis.push(createdEmoji);
            } else {
              failedEmojis.push(emoji);
            }
          } catch (error) {
            console.error(`Error stealing static emoji ${emoji}:`, error);
            failedEmojis.push(emoji);
          }
          continue;
        }
      } else if (arg.startsWith("http://") || arg.startsWith("https://")) {
        const url = arg;
        let emojiName = "emoji";
        try {
          const urlParts = new URL(url);
          const pathnameParts = urlParts.pathname.split("/");
          const filename = pathnameParts.pop() || "emoji";
          emojiName = filename.split(".")[0] || "emoji";
          emojiName = emojiName.replace(/[^a-zA-Z0-9_]/g, "_");
          if (emojiName.length > 32) {
            emojiName = emojiName.substring(0, 32);
          }

          const response = await axios.get(url, {
            responseType: "arraybuffer",
          });
          if (response.status !== 200) {
            console.log(
              `Image URL request failed for ${url}:`,
              response.status,
              response.statusText
            );
            failedEmojis.push(url);
            continue;
          }
          const buffer = Buffer.from(response.data, "binary");
          const createdEmoji = await message.guild?.emojis.create({
            name: emojiName,
            attachment: buffer,
          });
          if (!createdEmoji) failedEmojis.push(url);
          createdEmojis.push(createdEmoji);
        } catch (error) {
          console.error(`Error stealing emoji from URL ${url}:`, error);
          failedEmojis.push(url);
        }
      } else {
        failedEmojis.push(arg);
      }
    }

    reply.delete().catch(console.log);

    const success = (await replyEmbed(message, {
      title: `Stolen ${createdEmojis.length} emojis`,
      fields: createdEmojis.map((emoji) => ({
        name: `${emoji.name || "Unknown"}`,
        value: `${emoji}`,
        inline: true,
      })),
      type: "success",
    })) as Message<true>;
    if (failedEmojis.length > 0) {
      replyEmbed(success, {
        title: "Failed to steal",
        description: `Failed to steal ${failedEmojis.length} emojis`,
        fields: failedEmojis.map((emoji) => ({
          name:
            typeof emoji === "string" &&
            (emoji.startsWith("<a:") || emoji.startsWith("<:"))
              ? `${emoji.split(":")[1] || "Unknown"}`
              : `${emoji || "Unknown"}`,
          value:
            typeof emoji === "string" &&
            (emoji.startsWith("<a:") || emoji.startsWith("<:"))
              ? `\`${emoji}\``
              : `\`${emoji}\``,
          inline: true,
        })),
        type: "error",
        onlySend: true,
      });
    }
  },
} as MessageCommand;
