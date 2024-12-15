import { ContextMenuCommandBuilder, GuildTextBasedChannel } from "discord.js";
import { ContextMessageCommand } from "../../../../utils/types";
import { replyEmbed } from "../../../../utils/Utils";

export = {
  data: new ContextMenuCommandBuilder().setName("Resend").setType(3),
  execute: async (interaction, client) => {
    const channel = interaction.channel as GuildTextBasedChannel;
    if (!channel)
      return replyEmbed(interaction, {
        title: "Error",
        description: "Channel not found",
        type: "error",
      });
    const { content, embeds, attachments } = interaction.targetMessage;
    await interaction.reply({
      content,
      embeds,
      files: attachments.map((att) => ({
        attachment: att.url,
        name: att.name,
      })),
      ephemeral: true,
    });
  },
} as ContextMessageCommand;
