import { ContextMenuCommandBuilder, GuildMember } from "discord.js";
import { ContextUserCommand } from "../../../../utils/types";
import { replyEmbed } from "../../../../utils/Utils";
import { config } from "../../../../config";

export = {
  data: new ContextMenuCommandBuilder().setName("Info").setType(2),
  execute: async (interaction, client) => {
    const user = interaction.targetMember as GuildMember;
    if (!user)
      return replyEmbed(interaction, {
        title: "Error",
        description: "User not found",
        type: "error",
      });

    return replyEmbed(interaction, {
      title: `${config.media.emojis.faq} User Information ${config.media.emojis.faq}`,
      thumbnail: {
        url: config.media.images.profile,
      },
      image: { url: user.displayAvatarURL() },
      fields: [
        {
          name: `${config.media.emojis.arrow_kanan} User ID`,
          value: `\`${user.user.id}\``,
          inline: true,
        },
        {
          name: `${config.media.emojis.arrow_kanan} Username`,
          value: `\`${user.user.username}\``,
          inline: true,
        },
        {
          name: `${config.media.emojis.arrow_kanan}  Tag`,
          value: `\`#${user.user.discriminator}\` | <@${user.id}>`,
          inline: true,
        },
        {
          name: `${config.media.emojis.arrow_kanan} Is a Bot`,
          value: user.user.bot
            ? `Yes ${config.media.emojis.yes}`
            : `No ${config.media.emojis.no}`,
          inline: true,
        },
        {
          name: `${config.media.emojis.arrow_kanan} Account Created At`,
          value: `<t:${Math.floor(user.user.createdTimestamp / 1000)}:F>`,
          inline: true,
        },
        {
          name: `${config.media.emojis.arrow_kanan} Joined Server At`,
          value: `<t:${Math.floor(user.joinedTimestamp! / 1000)}:F>`,
          inline: true,
        },
        {
          name: `${config.media.emojis.arrow_kanan} Roles`,
          value:
            user.roles.cache.size > 1
              ? `${user.roles.cache
                  .filter((role) => role.name !== "@everyone")
                  .map((role) => `<@&${role.id}>`)
                  .join(", ")}`
              : "No Roles",
          inline: false,
        },
        {
          name: `${config.media.emojis.arrow_kanan} Permissions`,
          value:
            user.permissions.toArray().length > 0
              ? `${user.permissions
                  .toArray()
                  .map((permission) => `\`${permission}\``)
                  .join(", ")}`
              : "No Permissions",
          inline: false,
        },
      ],
      color: 0xffff00,
      footer: "user",
    });
  },
} as ContextUserCommand;
