import { version as DiscordJSVersion } from "discord.js";
import { config } from "../../../config";
import type { DMCommand } from "../../../utils/types";
import { replyEmbed } from "../../../utils/Utils";

const command: DMCommand = {
  name: "info",
  description: "Shows information about the bot",
  usage: "info",
  execute: async (message, _args, client) => {
    const rssMb = Math.round(process.memoryUsage.rss() / 1024 / 1024);
    const guildNames =
      client.guilds.cache.map((guild) => `- ${guild.name}`).join("\n") ||
      "None";

    return replyEmbed(message, {
      title: `${config.media.emojis.faq} ${client.user?.username} Information ${config.media.emojis.faq}`,
      thumbnail: { url: client.user?.displayAvatarURL() || "" },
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
          name: `${config.media.emojis.arrow_kanan} Memory`,
          value: `\`${rssMb} MB RSS\``,
          inline: true,
        },
        {
          name: `${config.media.emojis.arrow_kanan} Servers (${client.guilds.cache.size})`,
          value: `\`\`\`\n${guildNames.slice(0, 900)}\n\`\`\``,
          inline: false,
        },
        {
          name: `${config.media.emojis.arrow_kanan} Runtime`,
          value: `\`Bun v${Bun.version}\` | \`Discord.js v${DiscordJSVersion}\``,
          inline: true,
        },
        {
          name: `${config.media.emojis.arrow_kanan} Uptime`,
          value: `<t:${Math.floor((Date.now() - (client.uptime ?? 0)) / 1000)}:R>`,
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
};

export default command;
