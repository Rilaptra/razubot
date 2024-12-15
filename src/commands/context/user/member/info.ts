import { ContextMenuCommandBuilder, GuildMember } from "discord.js";
import { ContextUserCommand } from "../../../../utils/types";
import { loggerBot, replyEmbed } from "../../../../utils/Utils";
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
      title: "🕵️‍♀️ User Information 🕵️‍♂️",
      thumbnail: {
        url: config.media.images.profile,
      },
      image: { url: user.displayAvatarURL() },
      fields: [
        {
          name: "👤 User ID",
          value: `\`${user.user.id}\``,
          inline: true,
        },
        {
          name: "✨ Username",
          value: `\`${user.user.username}\``,
          inline: true,
        },
        {
          name: "🏷️  Tag",
          value: `\`#${user.user.discriminator}\` | <@${user.id}>`,
          inline: true,
        },
        {
          name: "🤖 Is a Bot",
          value: user.user.bot ? "✅ Yes" : "❌ No",
          inline: true,
        },
        {
          name: "📆 Account Created At",
          value: `<t:${Math.floor(user.user.createdTimestamp / 1000)}:F>`,
          inline: true,
        },
        {
          name: "🚀 Joined Server At",
          value: `<t:${Math.floor(user.joinedTimestamp! / 1000)}:F>`,
          inline: true,
        },
        {
          name: "🌈 Roles",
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
          name: "⚙️ Permissions",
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
      color: 0x0099ff,
      footer: "user",
    });
  },
} as ContextUserCommand;
