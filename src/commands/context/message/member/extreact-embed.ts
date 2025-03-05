import { APIEmbed, Colors, ContextMenuCommandBuilder } from "discord.js";
import { ContextMessageCommand } from "../../../../utils/types";
import { replyEmbed } from "../../../../utils/Utils";

export = {
  data: new ContextMenuCommandBuilder().setName("Extract Embeds").setType(3),
  execute: async (interaction, client) => {
    const { embeds } = interaction.targetMessage;

    if (!embeds) {
      return interaction.reply({
        embeds: [
          (await replyEmbed(interaction, {
            title: "Embed not found in this message",
            type: "error",
            onlyEmbed: true,
          })) as APIEmbed,
        ],
        ephemeral: true,
      });
    }

    const jsonEmbeds = embeds.map((embed) => embed.toJSON());

    await replyEmbed(interaction, {
      title: "Extracted Embeds",
      type: "success",
    });
    for (const jsonEmbed of jsonEmbeds) {
      try {
        await replyEmbed(interaction, {
          onlySend: true,
          color: Colors.Yellow,
          title: `Embed ${jsonEmbeds.indexOf(jsonEmbed) + 1}`,
          description: "```json\n" + JSON.stringify(jsonEmbed, null, 2) + "```",
          footer:
            jsonEmbeds.indexOf(jsonEmbed) === jsonEmbeds.length - 1
              ? {
                  text: interaction.targetMessage.member?.user.username || "",
                  icon_url:
                    interaction.targetMessage.member?.user.displayAvatarURL(),
                }
              : undefined,
        });
      } catch (error) {
        await replyEmbed(interaction, {
          onlySend: true,
          title: "Failed to send embed",
          type: "error",
        });
      }
    }
  },
} as ContextMessageCommand;
