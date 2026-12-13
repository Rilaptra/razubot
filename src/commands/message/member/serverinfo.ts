import type { APIEmbedField, Guild, Message } from "discord.js";

import { config } from "../../../config";
import type { MessageCommand } from "../../../utils/types";
import { replyEmbed } from "../../../utils/Utils";

const chunkFields = (fields: APIEmbedField[], chunkSize: number) => {
  const chunks: APIEmbedField[][] = [];
  for (let i = 0; i < fields.length; i += chunkSize) {
    chunks.push(fields.slice(i, i + chunkSize));
  }
  return chunks;
};

const command: MessageCommand = {
  name: "serverinfo",
  description: "Get information about the server",
  usage: "serverinfo",

  async execute(message: Message<true>) {
    const guild = message.guild as Guild;
    const features = guild.features.join(", ") || "No features";
    const roles = guild.roles.cache.size;
    const channels = guild.channels.cache.size;
    const members = guild.memberCount;
    const verfiedMembers = guild.members.cache.filter((member) =>
      member.roles.cache.has(config.stats.roles.visitor),
    ).size;
    const bots = guild.members.cache.filter((member) => member.user.bot).size;
    const emojis = guild.emojis.cache.size;
    const stickers = guild.stickers.cache.size;

    const fields: APIEmbedField[] = [
      {
        name: `${config.media.emojis.arrow_kanan} Server ID`,
        value: `\`${guild.id}\``,
        inline: true,
      },
      {
        name: `${config.media.emojis.arrow_kanan} Server Name`,
        value: `\`${guild.name}\``,
        inline: true,
      },
      {
        name: `${config.media.emojis.arrow_kanan} Server Owner`,
        value: `<@${guild.ownerId}>`,
        inline: true,
      },
      {
        name: `${config.media.emojis.arrow_kanan} Created At`,
        value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:F>`,
        inline: true,
      },
      {
        name: `${config.media.emojis.arrow_kanan} Members`,
        value: `${members}`,
        inline: true,
      },
      {
        name: `${config.media.emojis.arrow_kanan} Verified Members`,
        value: `${verfiedMembers}`,
        inline: true,
      },
      {
        name: `${config.media.emojis.arrow_kanan} Bots`,
        value: `${bots}`,
        inline: true,
      },
      {
        name: `${config.media.emojis.arrow_kanan} Channels`,
        value: `${channels}`,
        inline: true,
      },
      {
        name: `${config.media.emojis.arrow_kanan} Roles`,
        value: `${roles}`,
        inline: true,
      },
      {
        name: `${config.media.emojis.arrow_kanan} Emojis`,
        value: `${emojis}`,
        inline: true,
      },
      {
        name: `${config.media.emojis.arrow_kanan} Stickers`,
        value: `${stickers}`,
        inline: true,
      },
      {
        name: `${config.media.emojis.arrow_kanan} Features`,
        value: `${features}`,
        inline: false,
      },
      {
        name: `${config.media.emojis.arrow_kanan} Verification Level`,
        value: `${guild.verificationLevel}`,
        inline: true,
      },
      {
        name: `${config.media.emojis.arrow_kanan} Explicit Content Filter`,
        value: `${guild.explicitContentFilter}`,
        inline: true,
      },
      {
        name: `${config.media.emojis.arrow_kanan} NSFW Level`,
        value: `${guild.nsfwLevel}`,
        inline: true,
      },
      {
        name: `${config.media.emojis.arrow_kanan} Server Icon`,
        value: guild.iconURL() ?? "None",
        inline: true,
      },
      {
        name: `${config.media.emojis.arrow_kanan} Server Banner`,
        value: guild.bannerURL() ?? "None",
        inline: true,
      },
    ];

    const fieldChunks = chunkFields(fields, 25);

    for (let i = 0; i < fieldChunks.length; i++) {
      await replyEmbed(message, {
        title: `${config.media.emojis.faq} Server Information ${config.media.emojis.faq}${
          fieldChunks.length > 1 ? ` (Part ${i + 1}/${fieldChunks.length})` : ""
        }`,
        fields: fieldChunks[i],
        thumbnail: { url: guild.iconURL() || config.media.images.profile },
        color: 0xffff00,
        ...(i > 0 ? { onlySend: true } : {}),
      });
    }
  },
};

export default command;
