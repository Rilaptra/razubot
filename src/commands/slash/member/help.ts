import {
  SlashCommandBuilder,
  EmbedBuilder,
  APIEmbedField,
  ApplicationIntegrationType,
  InteractionContextType,
} from "discord.js";
import { SlashCommand } from "../../../utils/types";
import { loggerBot, colorANSI, replyEmbed } from "../../../utils/Utils";
import { config } from "../../../config";

export = {
  data: new SlashCommandBuilder()
    .setIntegrationTypes([
      ApplicationIntegrationType.GuildInstall,
      ApplicationIntegrationType.UserInstall,
    ])
    .setContexts([
      InteractionContextType.BotDM,
      InteractionContextType.Guild,
      InteractionContextType.PrivateChannel,
    ])
    .setName("help")
    .setDescription("Shows all available commands")
    .addStringOption((option) =>
      option
        .setName("command")
        .setDescription("Nama command yang ingin dicari")
        .setRequired(false)
        .setAutocomplete(true)
    ),
  autocomplete: async (interaction, client) => {
    const commandsArray = Array.from(client.slashCommands.values()).filter(
      (cmd) => cmd.data.name !== "help"
    );
    if (!interaction.memberPermissions?.has("Administrator")) {
      commandsArray.filter((cmd) => cmd.category === "member");
    }

    await interaction.respond(
      commandsArray.map((cmd) => {
        return { name: cmd.data.name, value: cmd.data.name };
      })
    );
    return;
  },
  execute: async (interaction, client) => {
    const commandName = interaction.options.getString("command");

    if (commandName) {
      const command = client.slashCommands.get(commandName);
      if (!command) {
        return interaction.reply({
          embeds: [
            {
              title: "🚫 Command tidak ditemukan",
              description: `Command ${commandName} tidak ditemukan`,
              color: 0xff0000,
            },
          ],
          ephemeral: true,
        });
      }
      return replyEmbed(interaction, {
        title: `🎉✨ Command Information: ${commandName} ✨🎉`,
        description: "Here's the detailed information you requested! 📜🔍",
        fields: [
          {
            name: "🔧 Usage",
            value: `\`/${command.data.name} ${command.data.options
              .map((option) => {
                const optionJson = option.toJSON();
                if (optionJson.required) {
                  return `<${optionJson.name}>`;
                }
                return `[${optionJson.name}](optional)`;
              })
              .join(" ")}\``,
            inline: true,
          },
          {
            name: "📝 Description",
            value: `${command.data.description} 🚀`,
            inline: true,
          },
          {
            name: "🎈 Fun Fact",
            value:
              "Did you know? Using commands can make you feel like a wizard! 🧙‍♂️✨",
            inline: false,
          },
        ],
        footer: {
          text: "Have a great day! 🌟",
          icon_url: client.user?.displayAvatarURL(),
        },
        color: 0x00ffff,
        thumbnail: {
          url: config.media.images.commandList,
        },
      });
    }

    const fields: APIEmbedField[] = [];

    const commandsArray = Array.from(client.slashCommands.values());

    const adminCommands = commandsArray.filter(
      (command: SlashCommand) => command.category === "admin"
    );
    if (adminCommands.length > 0) {
      fields.push({
        name: "👮‍♂️ Admin Commands",
        value: "***This command is only available to admins*** 🤫",
      });
      fields.push(
        ...adminCommands.map((command: SlashCommand) => ({
          name: `/${command.data.name} 🔥`,
          value: `- Usage: \`/${command.data.name}\` ${command.data.options
            .map((option) => {
              const optionJson = option.toJSON();
              if (optionJson.required) {
                return `<${optionJson.name}>`;
              }
              return `[${optionJson.name}](optional)`;
            })
            .join(" ")}\n - ***${command.data.description}*** 💬`,
        }))
      );
    }

    const memberCommands = commandsArray.filter(
      (command: SlashCommand) => command.category === "member"
    );
    if (memberCommands.length > 0) {
      fields.push({
        name: "👥 Member Commands",
        value: "***These command is available for all members*** 🎉",
      });
      fields.push(
        ...memberCommands.map((command: SlashCommand) => ({
          name: `/${command.data.name} 💻`,
          value: `- Usage: \`/${command.data.name} ${command.data.options
            .map((option) => {
              const optionJson = option.toJSON();
              if (optionJson.required) {
                return `<${optionJson.name}>`;
              }
              return `[${optionJson.name}](optional)`;
            })
            .join(" ")} \`\n - ***${command.data.description}*** 🤔`,
          inline: true,
        }))
      );
    }

    await replyEmbed(interaction, {
      title: "📚 Command List",
      description: "Here are all available commands: 🎉",
      fields,
      color: 0x00ffff,
      footer: {
        text: `Requested by ${interaction.user.username} 👋`,
        icon_url: interaction.user.displayAvatarURL(),
      },
      thumbnail: {
        url: config.media.images.commandList,
      },
    });

    loggerBot(
      `Executed command: ${interaction.commandName} by ${interaction.user.tag}`,
      false,
      colorANSI.FG_BRIGHT_WHITE
    );
  },
} as SlashCommand;
