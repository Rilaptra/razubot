import {
  SlashCommandBuilder,
  EmbedBuilder,
  APIEmbedField,
  ApplicationIntegrationType,
  InteractionContextType,
  ButtonBuilder,
  ActionRowBuilder,
  ButtonStyle,
  ComponentType,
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

    const commandsArray = Array.from(client.slashCommands.values());
    const categorizedCommands = commandsArray.reduce(
      (acc, command: SlashCommand) => {
        const category = command.category ?? "uncategorized"; // Default to 'uncategorized'
        if (!acc[category]) {
          acc[category] = [];
        }
        acc[category].push(command);
        return acc;
      },
      {} as Record<string, SlashCommand[]>
    );

    const categories = Object.keys(categorizedCommands);
    let currentPageIndex = 0;

    const generateEmbed = (index: number) => {
      const category = categories[index];
      const commandsInCategory = categorizedCommands[category];
      const fields: APIEmbedField[] = [];

      if (category === "admin") {
        fields.push({
          name: "👮‍♂️ Admin Commands",
          value: "***This command is only available to admins*** 🤫",
        });
      } else if (category === "member") {
        fields.push({
          name: "👥 Member Commands",
          value: "***These command is available for all members*** 🎉",
        });
      }

      fields.push(
        ...commandsInCategory.map((command: SlashCommand) => ({
          name: `/${command.data.name} ${category === "admin" ? "🔥" : "💻"}`,
          value: `- Usage: \`/${command.data.name} ${command.data.options
            .map((option) => {
              const optionJson = option.toJSON();
              if (optionJson.required) {
                return `<${optionJson.name}>`;
              }
              return `[${optionJson.name}](optional)`;
            })
            .join(" ")} \`\n - ***${command.data.description}*** ${
            category === "admin" ? "💬" : "🤔"
          }`,
          inline: category === "member",
        }))
      );

      return new EmbedBuilder()
        .setTitle("📚 Command List")
        .setDescription(
          `Page ${index + 1}/${
            categories.length
          } - Categories: ${categories.join(", ")}`
        )
        .addFields(fields)
        .setColor(0x00ffff)
        .setFooter({
          text: `Requested by ${interaction.user.username} 👋`,
          iconURL: interaction.user.displayAvatarURL() || undefined,
        })
        .setThumbnail(config.media.images.commandList);
    };

    const prevButton = new ButtonBuilder()
      .setCustomId("prev")
      .setLabel("Previous")
      .setStyle(ButtonStyle.Primary)
      .setDisabled(currentPageIndex === 0);

    const nextButton = new ButtonBuilder()
      .setCustomId("next")
      .setLabel("Next")
      .setStyle(ButtonStyle.Primary)
      .setDisabled(currentPageIndex === categories.length - 1);

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      prevButton,
      nextButton
    );

    const reply = await interaction.reply({
      embeds: [generateEmbed(currentPageIndex)],
      components: [row],
    });

    const collector = reply.createMessageComponentCollector({
      componentType: ComponentType.Button,
      time: 60000,
    });

    collector.on("collect", async (i) => {
      if (i.user.id !== interaction.user.id) {
        return i.reply({
          content: "Kamu tidak bisa menggunakan tombol ini!",
          ephemeral: true,
        });
      }

      if (i.customId === "prev") {
        currentPageIndex--;
      } else if (i.customId === "next") {
        currentPageIndex++;
      }

      prevButton.setDisabled(currentPageIndex === 0);
      nextButton.setDisabled(currentPageIndex === categories.length - 1);

      await i.update({
        embeds: [generateEmbed(currentPageIndex)],
        components: [row],
      });
    });

    collector.on("end", () => {
      try {
        interaction.editReply({ components: [] });
      } catch (error) {
        loggerBot(
          `Error editing reply on collector end: ${error}`,
          true,
          colorANSI.FG_RED
        );
      }
    });

    loggerBot(
      `Executed command: ${interaction.commandName} by ${interaction.user.tag}`,
      false,
      colorANSI.FG_BRIGHT_WHITE
    );
  },
} as SlashCommand;
