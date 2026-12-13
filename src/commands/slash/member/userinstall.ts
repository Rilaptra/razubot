import { MessageFlags, SlashCommandBuilder } from "discord.js";

import type { SlashCommand } from "../../../utils/types";

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName("userinstall")
    .setDescription("Install the bot as a user app")
    .setIntegrationTypes(1)
    .setContexts(0, 1, 2),
  execute: async (interaction, client) => {
    const installUrl = `https://discord.com/oauth2/authorize?client_id=${client.user?.id}&integration_type=1&scope=applications.commands`;
    await interaction.reply({
      content: `Install RazuBot as a User App: <${installUrl}>`,
      flags: MessageFlags.Ephemeral,
    });
  },
};

export default command;
