import {
  AttachmentBuilder,
  Colors,
  ContextMenuCommandBuilder,
  MessageFlags,
  type APIEmbed,
} from "discord.js";
import type { ContextMessageCommand } from "../../../../utils/types";
import { buildEmbed, replyEmbed } from "../../../../utils/Utils";

const command: ContextMessageCommand = {
  data: new ContextMenuCommandBuilder().setName("Extract Embeds").setType(3),
  execute: async (interaction) => {
    const { embeds } = interaction.targetMessage;

    if (embeds.length === 0) {
      await interaction.reply({
        embeds: [
          buildEmbed(interaction, {
            title: "Embed not found in this message",
            type: "error",
          }),
        ],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const jsonEmbeds = embeds.map((embed) => embed.toJSON());
    const outEmbeds: APIEmbed[] = [];
    const files: AttachmentBuilder[] = [];

    for (let i = 0; i < jsonEmbeds.length; i++) {
      const serialized = JSON.stringify(jsonEmbeds[i], null, 2);
      if (serialized.length <= 3900) {
        outEmbeds.push({
          color: Colors.Yellow,
          title: `Embed ${i + 1}`,
          description: `\`\`\`json\n${serialized}\n\`\`\``,
          footer:
            i === jsonEmbeds.length - 1
              ? {
                  text: interaction.targetMessage.author.username,
                  icon_url: interaction.targetMessage.author.displayAvatarURL(),
                }
              : undefined,
        });
      } else {
        files.push(
          new AttachmentBuilder(Buffer.from(serialized, "utf8"), {
            name: `embed-${i + 1}.json`,
          }),
        );
      }
    }

    await interaction.reply({
      embeds:
        outEmbeds.length > 0
          ? outEmbeds.slice(0, 10)
          : [
              buildEmbed(interaction, {
                title: "Extracted Embeds",
                description:
                  "Embed JSON was too large, attached as `.json` files.",
                type: "success",
              }),
            ],
      files: files.slice(0, 10),
      flags: MessageFlags.Ephemeral,
    });
  },
};

export default command;
