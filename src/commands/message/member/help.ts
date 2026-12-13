import {
  Message,
  EmbedBuilder,
  APIEmbedField,
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder,
  Colors,
} from "discord.js";
import { MessageCommand } from "../../../utils/types";
import { config } from "../../../config";
import { loggerBot, replyEmbed } from "../../../utils/Utils";

const command: MessageCommand = {
  name: "help",
  description: "Shows all available commands with pagination",
  usage: "help [command/category](optional)",
  category: "member",
  execute: async (message: Message, args, client) => {
    if (!message.channel.isTextBased()) return;
    if (!message.channel.isSendable())
      return loggerBot(
        `Cannot send message in channel ${message.channel.id}`,
        true,
      );
    const commandsArray = Array.from(client.commands.values());
    const categories = [
      ...new Set(commandsArray.map((cmd) => cmd.category || "uncategorized")),
    ].sort();
    const generateCategoryEmbed = (
      category: string,
      cmds: MessageCommand[],
      page: number,
      totalPages: number,
    ) => {
      const fields: APIEmbedField[] = [];
      fields.push({
        name: `${
          config.media.emojis.crown
        } • ⟩ **${category.toUpperCase()} Commands**`,
        value: `**Prefix: "\`${config.prefix}<command>\`"** (_Page [${page}/${totalPages}]_)`,
      });
      fields.push(
        ...cmds.map((command: MessageCommand) => ({
          name: `${config.media.emojis.arrow_kanan} \`${config.prefix}${command.name}\``,
          value: `- ***${command.description}***\n - Usage: \`${config.prefix}${command.usage}\``,
          inline: true,
        })),
      );

      return new EmbedBuilder()
        .setTitle(
          `${
            config.media.emojis.faq
          } **Command List - ${category.toUpperCase()}** ${
            config.media.emojis.faq
          }`,
        )
        .addFields(fields)
        .setColor(Colors.Green)
        .setFooter({
          text: `Requested by ${message.author.username} | Page ${page} of ${totalPages}`,
          iconURL: message.author.displayAvatarURL() || "",
        })
        .setThumbnail(config.media.images.commandList);
    };

    if (args.length > 0) {
      const query = args[0].toLowerCase();
      const command = client.commands.get(query);
      if (command) {
        return replyEmbed(message, {
          title: `${config.media.emojis.alert} Command Information: **${query}** ${config.media.emojis.alert}`,
          description: `Here's the detailed information you requested! 📜🔍`,
          fields: [
            {
              name: `${config.media.emojis.arrow_kanan} **Usage**`,
              value: `\`${config.prefix}${command.usage}\``,
              inline: true,
            },
            {
              name: `${config.media.emojis.arrow_kanan} **Description**`,
              value: `${command.description} 🚀`,
              inline: true,
            },
          ],
          footer: {
            text: `Have a great day! ${config.media.emojis.yeap}`,
            icon_url: client.user?.displayAvatarURL() || "",
          },
          color: 0x00ffff,
          thumbnail: {
            url: config.media.images.commandList,
          },
        });
      }

      if (
        query !== "uncategorized" &&
        query !== "admin" &&
        query !== "member"
      ) {
        return replyEmbed(message, {
          title: `Command Not Found ${config.media.emojis.nope}`,
          description: `The command \`${query}\` does not exist ${config.media.emojis.alert}. Try \`${config.prefix}help\` to see all available commands.`,
          type: "error",
        });
      }
      if (categories.includes(query)) {
        const category = query;
        const categoryCommands = commandsArray
          .filter((cmd) => cmd.category === category)
          .sort((a, b) => a.name.localeCompare(b.name));
        if (categoryCommands.length === 0) {
          return replyEmbed(message, {
            title: `No commands in category ${category}`,
            description: `There are no commands in the category \`${category}\`.`,
            type: "error",
          });
        }

        const commandPages: EmbedBuilder[] = [];
        const commandsPerPage = 5;
        const totalPages = Math.ceil(categoryCommands.length / commandsPerPage);

        for (let i = 0; i < totalPages; i++) {
          const cmdsForPage = categoryCommands.slice(
            i * commandsPerPage,
            (i + 1) * commandsPerPage,
          );
          commandPages.push(
            generateCategoryEmbed(category, cmdsForPage, i + 1, totalPages),
          );
        }

        let currentPageIndex = 0;
        const prevButton = new ButtonBuilder()
          .setCustomId("prev")
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(currentPageIndex === 0)
          .setEmoji(config.media.emojis.arrow_kiri);

        const nextButton = new ButtonBuilder()
          .setCustomId("next")
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(currentPageIndex === commandPages.length - 1)
          .setEmoji(config.media.emojis.arrow_kanan);

        const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
          prevButton,
          nextButton,
        );

        const helpMessage = await message.channel.send({
          embeds: [commandPages[currentPageIndex]],
          components: commandPages.length > 1 ? [row] : [],
        });

        if (commandPages.length > 1) {
          const collector = helpMessage.createMessageComponentCollector({
            filter: (i) =>
              (i.customId === "prev" || i.customId === "next") &&
              i.user.id === message.author.id,
            time: 60000,
          });

          collector.on("collect", async (i) => {
            if (i.customId === "next") {
              currentPageIndex = (currentPageIndex + 1) % commandPages.length;
            } else if (i.customId === "prev") {
              currentPageIndex =
                (currentPageIndex - 1 + commandPages.length) %
                commandPages.length;
            }
            prevButton.setDisabled(currentPageIndex === 0);
            nextButton.setDisabled(
              currentPageIndex === commandPages.length - 1,
            );
            row.setComponents(prevButton, nextButton);

            await i.update({
              embeds: [commandPages[currentPageIndex]],
              components: [row],
            });
          });

          collector.on("end", () => {
            if (helpMessage) {
              prevButton.setDisabled(true);
              nextButton.setDisabled(true);
              row.setComponents(prevButton, nextButton);
              helpMessage.edit({ components: [row] }).catch((error) => {
                loggerBot(
                  `Error editing help message on collector end: ${error}`,
                  true,
                );
              });
            }
          });
        }
        return;
      }

      return replyEmbed(message, {
        title: `Command/Category Not Found ${config.media.emojis.nope}`,
        description: `The command or category \`${query}\` does not exist ${config.media.emojis.alert}. Try \`${config.prefix}help\` to see all available commands and categories.`,
        type: "error",
      });
    }

    const categoryPages: { [category: string]: EmbedBuilder[] } =
      categories.reduce(
        (pages, category) => {
          const cmds = commandsArray
            .filter((cmd) => cmd.category === category)
            .sort((a, b) => a.name.localeCompare(b.name));
          if (cmds.length > 0) {
            const commandEmbedPages: EmbedBuilder[] = [];
            const commandsPerPage = 5;
            const totalPages = Math.ceil(cmds.length / commandsPerPage);
            for (let i = 0; i < totalPages; i++) {
              const cmdsForPage = cmds.slice(
                i * commandsPerPage,
                (i + 1) * commandsPerPage,
              );
              commandEmbedPages.push(
                generateCategoryEmbed(category, cmdsForPage, i + 1, totalPages),
              );
            }
            pages[category] = commandEmbedPages;
          }
          return pages;
        },
        {} as { [category: string]: EmbedBuilder[] },
      );

    if (Object.keys(categoryPages).length === 0) {
      return replyEmbed(message, {
        title: "No commands available",
        description: "There are no commands available to display.",
        type: "error",
      });
    }

    let currentCategoryIndex = 0;
    let currentPageIndex = 0;
    const categoryKeys = Object.keys(categoryPages).sort();
    let currentCategory = categoryKeys[currentCategoryIndex];
    let currentPages = categoryPages[currentCategory];
    let currentPage = currentPages[currentPageIndex];

    const prevButton = new ButtonBuilder()
      .setCustomId("prev")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(currentPageIndex === 0 && currentCategoryIndex === 0)
      .setEmoji(config.media.emojis.arrow_kiri);

    const nextButton = new ButtonBuilder()
      .setCustomId("next")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(
        currentPageIndex === currentPages.length - 1 &&
          currentCategoryIndex === categoryKeys.length - 1,
      )
      .setEmoji(config.media.emojis.arrow_kanan);

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      prevButton,
      nextButton,
    );

    let helpMessage: Message;
    try {
      helpMessage = await message.channel.send({
        embeds: [currentPage],
        components: categoryKeys.length > 0 ? [row] : [],
      });
    } catch (error) {
      loggerBot(`Error sending help message: ${error}`, true);
      return;
    }

    if (categoryKeys.length > 0) {
      const collector = helpMessage.createMessageComponentCollector({
        filter: (i) =>
          (i.customId === "prev" || i.customId === "next") &&
          i.user.id === message.author.id,
        time: 120000,
      });

      collector.on("collect", async (i) => {
        if (i.customId === "next") {
          if (currentPageIndex < currentPages.length - 1) {
            currentPageIndex++;
          } else if (currentCategoryIndex < categoryKeys.length - 1) {
            currentCategoryIndex++;
            currentCategory = categoryKeys[currentCategoryIndex];
            currentPages = categoryPages[currentCategory];
            currentPageIndex = 0;
          }
        } else if (i.customId === "prev") {
          if (currentPageIndex > 0) {
            currentPageIndex--;
          } else if (currentCategoryIndex > 0) {
            currentCategoryIndex--;
            currentCategory = categoryKeys[currentCategoryIndex];
            currentPages = categoryPages[currentCategory];
            currentPageIndex = currentPages.length - 1;
          }
        }

        currentPage = currentPages[currentPageIndex];

        prevButton.setDisabled(
          currentPageIndex === 0 && currentCategoryIndex === 0,
        );
        nextButton.setDisabled(
          currentPageIndex === currentPages.length - 1 &&
            currentCategoryIndex === categoryKeys.length - 1,
        );
        row.setComponents(prevButton, nextButton);

        await i.update({
          embeds: [currentPage],
          components: [row],
        });
      });

      collector.on("end", () => {
        if (helpMessage) {
          prevButton.setDisabled(true);
          nextButton.setDisabled(true);
          row.setComponents(prevButton, nextButton);
          helpMessage.edit({ components: [row] }).catch((error) => {
            loggerBot(
              `Error editing help message on collector end: ${error}`,
              true,
            );
          });
        }
      });
    }
  },
};

export default command;
