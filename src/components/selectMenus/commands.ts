import { APIEmbedField } from "discord.js";
import { config } from "../../config";
import { replyEmbed } from "../../utils/Utils";
import { SelectMenuComponent } from "../../utils/types";

export = {
  customId: "commands",
  execute: (interaction, client) => {
    const command = client.commands.get(interaction.values[0]);
    if (!command)
      return replyEmbed(interaction, {
        title: "Error",
        description: "Command not found!",
        type: "error",
        onlySend: true,
      });
    const commandArray = Object.entries(command)
      .filter(([key, value]) => typeof value === "string")
      .map(
        ([key, value]) =>
          ({
            name: `✨ • ${key.toUpperCase()} • ✨`,
            value: `\`\`\`${value}\`\`\``,
            inline: true,
          } as APIEmbedField)
      );
    interaction.reply({
      embeds: [
        {
          title: "🎉 Command Information 🎉",
          description: "Here's the detailed information you requested! 📜🔍",
          timestamp: new Date().toISOString(),
          footer: {
            text: client.user?.username || "",
            icon_url: client.user?.displayAvatarURL(),
          },
          color: 0x0099ff,
          thumbnail: { url: config.media.images.commandList },
          fields: commandArray,
        },
      ],
    });
  },
} as SelectMenuComponent;
