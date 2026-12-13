import {
  ComponentType,
  EmbedBuilder,
  type APIEmbed,
  type CacheType,
  type Message,
  type StringSelectMenuInteraction,
} from "discord.js";
import {
  createLanguageSelectMenu,
  TRANSLATE_SELECT_ID_PREFIX,
} from "../../../components/selectMenus/translateLanguageSelect";
import {
  detectLanguage,
  GeminiAI,
  translateText,
} from "../../../services/gemini";
import type { MessageCommand } from "../../../utils/types";
import { loggerBot, replyEmbed } from "../../../utils/Utils";

const command: MessageCommand = {
  name: "translate",
  description: "Translates text using Gemini AI",
  usage:
    "translate <text to translate> | OR reply to a message with `translate`",
  execute: async (message, args) => {
    // 1. Determine Text to Translate
    let textToTranslate: string | null = null;
    let sourceMessage = message; // Default to the command message

    if (args.length > 0) {
      textToTranslate = args.join(" ");
    } else if (message.reference && message.reference.messageId) {
      try {
        const referencedMessage = await message.channel.messages.fetch(
          message.reference.messageId,
        );
        sourceMessage = referencedMessage; // Use referenced message for content and embeds
        textToTranslate =
          referencedMessage.content ||
          referencedMessage.embeds?.[0]?.description ||
          null;
      } catch (fetchError) {
        loggerBot("Failed to fetch referenced message for translation", true);
        await replyEmbed(message, {
          title: "Error",
          description: "Could not fetch the message you replied to.",
          type: "error",
        });
        return;
      }
    }

    if (!textToTranslate || textToTranslate.trim().length === 0) {
      await replyEmbed(message, {
        title: "Missing Text",
        description:
          "Please provide text to translate or reply to a message containing text.",
        type: "error",
      });
      return;
    }

    if (!Bun.env.GEMINI_API_KEY) {
      loggerBot("Configuration error: GEMINI_API_KEY is not set.", true);
      await replyEmbed(message, {
        title: "Configuration Error",
        description: "GEMINI_API_KEY is not set. Please contact the bot owner.",
        type: "error",
      });
      return;
    }

    const originalLanguage = await detectLanguage(textToTranslate);

    // 4. Create Select Menu
    // Use message.id to ensure component uniqueness for this specific command invocation
    const selectRow = createLanguageSelectMenu(message.id, originalLanguage);

    // 5. Send Select Menu
    let selectMessage: Message;
    try {
      selectMessage = await message.reply({
        content: `Original language seems to be **${
          originalLanguage === "unknown"
            ? "Unknown (Select target language)"
            : originalLanguage + " (Select target language)"
        }**:`,
        components: [selectRow],
        allowedMentions: { repliedUser: false }, // Don't ping the user on the select menu
      });
    } catch (replyError) {
      loggerBot("Failed to send language select menu via reply", true);
      console.error(replyError);
      // Attempt to send in channel if reply fails
      try {
        selectMessage = await message.channel.send({
          content: `${message.author}, Original language seems to be **${
            originalLanguage === "unknown"
              ? "Unknown (Select target language)"
              : originalLanguage + " (Select target language)"
          }**:`,
          components: [selectRow],
        });
      } catch (sendError) {
        loggerBot(
          "Failed to send language select menu in channel either",
          true,
        );
        console.error(sendError);
        return; // Cannot proceed
      }
    }

    // 6. Wait for Select Menu Interaction
    let selectInteraction: StringSelectMenuInteraction<CacheType>;
    try {
      // Filter checks user, customId prefix, and the specific message.id suffix
      const collectorFilter = (i: StringSelectMenuInteraction<CacheType>) =>
        i.user.id === message.author.id &&
        i.customId.startsWith(TRANSLATE_SELECT_ID_PREFIX) &&
        i.customId === `${TRANSLATE_SELECT_ID_PREFIX}${message.id}`;

      selectInteraction =
        await selectMessage.awaitMessageComponent<ComponentType.StringSelect>({
          filter: collectorFilter,
          componentType: ComponentType.StringSelect,
          time: 60_000, // 60 seconds timeout
        });
    } catch (error) {
      loggerBot(
        `Translation language selection timed out for ${message.author.tag}.`,
        false,
      );
      try {
        await selectMessage.edit({
          content: "You didn't select a language in time. Please try again.",
          components: [], // Remove select menu
        });
      } catch (editError) {
        loggerBot("Failed to edit message after select timeout", true);
      }
      return;
    }

    const targetLanguage = selectInteraction.values[0];

    // Update the message to show selection and indicate processing
    try {
      await selectInteraction.update({
        // Update the interaction (ephemeral ack) AND edit the original message
        content: `Translating from ${
          originalLanguage === "unknown"
            ? "detected language"
            : originalLanguage
        } to **${targetLanguage}**... (This might take a moment)`,
        components: [], // Remove select menu
      });
      // selectMessage is now implicitly updated by the interaction update
    } catch (updateError) {
      loggerBot(
        "Failed to update select interaction. Editing message instead.",
        true,
      );
      try {
        await selectMessage.edit({
          content: `Translating from ${
            originalLanguage === "unknown"
              ? "detected language"
              : originalLanguage
          } to **${targetLanguage}**... (This might take a moment)`,
          components: [], // Remove select menu
        });
      } catch (editError) {
        loggerBot("Failed to edit message after selection.", true);
        // Continue anyway, the user knows the selection was made
      }
    }

    const translated = {
      content: "",
      embeds: [] as { original: APIEmbed; translatedDesc: string | null }[],
    };
    let translationErrorOccurred = false;
    const translationPlaceholder = `[Translation Error: Failed to translate to ${targetLanguage}]`;

    const originalContent =
      args.length > 0 ? textToTranslate : sourceMessage.content;
    if (originalContent && originalContent.trim().length > 0) {
      const text = await translateText(originalContent, targetLanguage);
      translated.content = text?.trim() ?? translationPlaceholder;
      if (!text) translationErrorOccurred = true;
    }

    const originalEmbeds = args.length > 0 ? [] : sourceMessage.embeds;
    for (const embed of originalEmbeds) {
      let translatedDesc: string | null = null;
      if (embed.description && embed.description.trim().length > 0) {
        const text = await translateText(embed.description, targetLanguage);
        translatedDesc = text?.trim() ?? translationPlaceholder;
        if (!text) translationErrorOccurred = true;
      }
      translated.embeds.push({ original: embed.toJSON(), translatedDesc });
    }

    // 8. Format Final Embeds
    const finalEmbeds = translated.embeds.map((embedData) => {
      const newEmbed = new EmbedBuilder(embedData.original); // Recreate from JSON
      if (embedData.translatedDesc) {
        newEmbed.setDescription(embedData.translatedDesc);
      }
      // Ensure footer text doesn't exceed limit
      const footerBase = newEmbed.data.footer?.text
        ? newEmbed.data.footer.text + " • "
        : "";
      const footerAddon = `Translated to ${targetLanguage}`;
      newEmbed.setFooter({
        text: (footerBase + footerAddon).substring(0, 2048),
        iconURL: newEmbed.data.footer?.icon_url ?? GeminiAI.icon_url,
      });
      return newEmbed;
    });

    // // 9. Create Reply Button
    // // We pass the ID of the *original* message being translated or replied to
    // const buttonRow = createReplyButton(
    //   sourceMessage.id,
    //   originalLanguage,
    //   targetLanguage
    // );

    // 10. Send Final Result
    // Edit the "Translating..." message (selectMessage) with the result
    try {
      // If only embeds were translated, and original content was empty, keep translated content empty
      const finalContent =
        translated.content === translationPlaceholder || translated.content
          ? translated.content
          : "";

      // Check if both content and embeds are essentially empty or errored
      const isEmptyResult =
        (!finalContent || finalContent === translationPlaceholder) &&
        (!finalEmbeds.length ||
          finalEmbeds.every(
            (e) =>
              !e.data.description ||
              e.data.description === translationPlaceholder,
          ));

      if (isEmptyResult && !translationErrorOccurred) {
        await selectMessage.edit({
          content: `Original message has no text content or embed descriptions to translate to ${targetLanguage}.`,
          embeds: [],
          components: [], // No button if nothing was translated
        });
      } else {
        await selectMessage.edit({
          content: finalContent || null, // Use null if empty to avoid sending ""
          embeds: finalEmbeds,
          // components: [buttonRow], // Add the reply button
          allowedMentions: { repliedUser: false }, // Don't ping on the final result either
        });
      }
      loggerBot(
        `Translation to ${targetLanguage} completed for ${message.author.tag}.`,
      );
    } catch (error) {
      loggerBot("Failed to edit message with final translation result", true);
      console.error(error);
      // As a fallback, try sending a new message if editing failed
      try {
        await message.channel.send({
          content:
            translated.content ||
            `(See embeds for translation to ${targetLanguage})`,
          embeds: finalEmbeds,
          // components: [buttonRow],
          reply: { messageReference: message, failIfNotExists: false }, // Try replying to original command
        });
      } catch (fallbackError) {
        loggerBot("Failed to send fallback translation message.", true);
        console.error(fallbackError);
        // Final fallback: inform user of error
        await replyEmbed(message, {
          title: "Error",
          description:
            "An error occurred while displaying the translation result.",
          type: "error",
        });
      }
    }
  },
};

export default command;
