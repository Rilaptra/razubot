import type { APIEmbedField } from "discord.js";

import { config } from "../../config";
import type { SelectMenuComponent } from "../../utils/types";
import { replyEmbed } from "../../utils/Utils";

const selectMenu: SelectMenuComponent = {
  customId: "commands",
  execute: async (interaction, client) => {
    const command = client.commands.get(interaction.values[0]);
    if (!command) {
      return replyEmbed(interaction, {
        title: "Error",
        description: "Command not found!",
        type: "error",
        ephemeral: true,
      });
    }

    const commandFields: APIEmbedField[] = Object.entries(command)
      .filter(([, value]) => typeof value === "string")
      .map(([key, value]) => ({
        name: `${config.media.emojis.faq} • ${key.charAt(0).toUpperCase() + key.slice(1)} • ${config.media.emojis.faq}`,
        value: `\`\`\`${value}\`\`\``,
        inline: true,
      }));

    await interaction.reply({
      embeds: [
        {
          title: `${config.media.emojis.announcement} Command Information ${config.media.emojis.announcement}`,
          description: "Here's the detailed information you requested!",
          timestamp: new Date().toISOString(),
          footer: {
            text: interaction.user.username,
            icon_url: interaction.user.displayAvatarURL(),
          },
          color: 0xffff00,
          thumbnail: { url: config.media.images.commandList },
          fields: commandFields,
        },
      ],
    });
  },
};

export default selectMenu;
