import { version as DiscordJSVersion } from "discord.js";
import { config } from "../../../config";
import { DMCommand } from "../../../utils/types";
import { replyEmbed } from "../../../utils/Utils";

export = {
  name: "info",
  description: "Shows information about the bot",
  usage: "info",
  execute: async (message, args, client) => {
    await client.guilds.fetch();
    return await replyEmbed(message, {
      title: `${config.media.emojis.faq} ${client.user?.username} Information ${config.media.emojis.faq}`,
      thumbnail: {
        url: client.user?.displayAvatarURL() || "",
      },
      fields: [
        {
          name: `${config.media.emojis.arrow_kanan} User ID`,
          value: `\`${client.user?.id}\``,
          inline: true,
        },
        {
          name: `${config.media.emojis.arrow_kanan} Username`,
          value: `\`${client.user?.username}\``,
          inline: true,
        },
        {
          name: `${config.media.emojis.arrow_kanan} Profile Link`,
          value: `${client.user?.displayAvatarURL() || ""}`,
          inline: true,
        },
        {
          name: `${config.media.emojis.arrow_kanan} Server Joined ${client.guilds.cache.size}`,
          value: `\`- ${client.guilds.cache
            .map((guild) => guild.name)
            .join("\n- ")}\``,
          inline: true,
        },
        {
          name: `${config.media.emojis.arrow_kanan} System`,
          value: `\`Node.js v${process.version}\` | \`Discord.js v${DiscordJSVersion}\``,
          inline: true,
        },
        {
          name: `${config.media.emojis.arrow_kanan} Uptime`,
          value: `<t:${Math.floor(
            typeof client.uptime === "number"
              ? (Date.now() - client.uptime) / 1000
              : 0
          )}:R>`,
          inline: true,
        },
        {
          name: `${config.media.emojis.arrow_kanan} Prefix`,
          value: `\`${config.prefix}\``,
          inline: true,
        },
        {
          name: `${config.media.emojis.arrow_kanan} Developer`,
          value: `<@${config.owner}>`,
          inline: true,
        },
      ],
    });
  },
} as DMCommand;
