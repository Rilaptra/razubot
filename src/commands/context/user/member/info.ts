import { ContextMenuCommandBuilder } from "discord.js";
import { config } from "../../../../config";
import type { ContextUserCommand } from "../../../../utils/types";
import { replyEmbed } from "../../../../utils/Utils";

const command: ContextUserCommand = {
  data: new ContextMenuCommandBuilder()
    .setName("Info")
    .setType(2)
    .setIntegrationTypes(0, 1)
    .setContexts(0, 1, 2),
  execute: async (interaction, client) => {
    const user = await client.users
      .fetch(interaction.targetId)
      .catch(() => null);
    if (!user) {
      return replyEmbed(interaction, {
        title: "Error",
        description: "User not found",
        type: "error",
        ephemeral: true,
      });
    }

    return replyEmbed(interaction, {
      title: `${config.media.emojis.faq} User Information ${config.media.emojis.faq}`,
      thumbnail: { url: config.media.images.profile },
      image: { url: user.displayAvatarURL({ size: 512 }) },
      fields: [
        {
          name: `${config.media.emojis.arrow_kanan} User ID`,
          value: `\`${user.id}\``,
          inline: true,
        },
        {
          name: `${config.media.emojis.arrow_kanan} Username`,
          value: `\`${user.username}\``,
          inline: true,
        },
        {
          name: `${config.media.emojis.arrow_kanan} Display`,
          value: `${user.globalName ? `\`${user.globalName}\` | ` : ""}<@${user.id}>`,
          inline: true,
        },
        {
          name: `${config.media.emojis.arrow_kanan} Is a Bot`,
          value: user.bot
            ? `Yes ${config.media.emojis.yes}`
            : `No ${config.media.emojis.no}`,
          inline: true,
        },
        {
          name: `${config.media.emojis.arrow_kanan} Account Created At`,
          value: `<t:${Math.floor(user.createdTimestamp / 1000)}:F>`,
          inline: true,
        },
      ],
      color: 0xffff00,
      footer: "user",
    });
  },
};

export default command;
