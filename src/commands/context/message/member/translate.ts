import {
  ComponentType,
  ContextMenuCommandBuilder,
  EmbedBuilder,
  MessageFlags,
  type APIEmbed,
  type ButtonInteraction,
  type CacheType,
  type Message,
  type ModalSubmitInteraction,
  type StringSelectMenuInteraction,
} from "discord.js";
import {
  createReplyButton,
  parseReplyButtonId,
  TRANSLATE_REPLY_BUTTON_ID_PREFIX,
} from "../../../../components/buttons/translateReplyButton";
import {
  createReplyModal,
  parseReplyModalId,
  TRANSLATE_MODAL_ID_PREFIX,
  TRANSLATE_MODAL_TEXT_INPUT_ID,
} from "../../../../components/modals/translateReplyModal";
import {
  createLanguageSelectMenu,
  TRANSLATE_SELECT_ID_PREFIX,
} from "../../../../components/selectMenus/translateLanguageSelect";
import {
  detectLanguage,
  GeminiAI,
  translateText,
} from "../../../../services/gemini";
import type { ContextMessageCommand } from "../../../../utils/types";
import { loggerBot } from "../../../../utils/Utils";

const command: ContextMessageCommand = {
  data: new ContextMenuCommandBuilder()
    .setName("Translate")
    .setType(3)
    .setIntegrationTypes(0, 1)
    .setContexts(0, 1, 2),
  execute: async (interaction) => {
    try {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    } catch (error) {
      loggerBot(`Failed to defer reply for translation: ${error}`, true);
      return;
    }

    if (!Bun.env.GEMINI_API_KEY) {
      await interaction
        .editReply({
          content:
            "Configuration error: GEMINI_API_KEY is not set. Please contact the bot owner.",
        })
        .catch(() => {});
      return;
    }

    const { content, embeds } = interaction.targetMessage;
    const textToDetect = content || embeds?.[0]?.description || "";

    if (!textToDetect) {
      await interaction
        .editReply({
          content: "This message doesn't contain any text to translate.",
        })
        .catch(() => {});
      return;
    }

    const originalLanguage = await detectLanguage(textToDetect);

    // 4. Buat Select Menu using component function
    const selectRow = createLanguageSelectMenu(
      interaction.id,
      originalLanguage,
    );

    // 5. Tampilkan Select Menu (edit reply awal) dan dapatkan Message object
    let selectMessage: Message;
    try {
      selectMessage = await interaction.editReply({
        content: `Original language seems to be **${
          originalLanguage === "unknown"
            ? "Unknown (Select target language)"
            : originalLanguage + " (Select target language)"
        }**:`,
        components: [selectRow],
      });
    } catch (editError) {
      loggerBot("Failed to edit reply to show select menu", true);
      console.error(editError);
      return; // Tidak bisa melanjutkan jika gagal menampilkan menu
    }

    // 6. Tunggu Pilihan Select Menu
    let selectInteraction: StringSelectMenuInteraction<CacheType>;
    try {
      // Filter uses the updated prefix (ending with ':')
      const collectorFilter = (i: StringSelectMenuInteraction<CacheType>) =>
        i.user.id === interaction.user.id &&
        i.customId.startsWith(TRANSLATE_SELECT_ID_PREFIX) &&
        i.customId === `${TRANSLATE_SELECT_ID_PREFIX}${interaction.id}`;

      // Panggil awaitMessageComponent pada message yang berisi select menu
      selectInteraction =
        await selectMessage.awaitMessageComponent<ComponentType.StringSelect>({
          filter: collectorFilter,
          componentType: ComponentType.StringSelect,
          time: 60_000, // Timeout 60 detik
        });
    } catch (error) {
      loggerBot("Translation language selection timed out.", false);
      try {
        await interaction.editReply({
          content: "You didn't select a language in time. Please try again.",
          components: [], // Hapus select menu
        });
      } catch (editError) {
        loggerBot("Failed to edit reply after select timeout", true);
      }
      return;
    }

    const targetLanguage = selectInteraction.values[0];

    // Beri feedback sementara setelah pemilihan (update interaksi select menu)
    try {
      await selectInteraction.update({
        content: `Translating from ${
          originalLanguage === "unknown"
            ? "detected language"
            : originalLanguage
        } to **${targetLanguage}**... (This might take a moment)`,
        components: [], // Hapus select menu setelah dipilih
      });
    } catch (updateError) {
      loggerBot("Failed to update select interaction", true);
      // Lanjutkan proses terjemahan meskipun update gagal
    }

    const translated = {
      content: "",
      embeds: [] as { original: APIEmbed; translatedDesc: string | null }[],
    };
    let translationErrorOccurred = false;

    if (content.trim().length > 0) {
      const text = await translateText(content, targetLanguage);
      translated.content = text ?? "[Content Translation Error]";
      if (!text) translationErrorOccurred = true;
    }

    for (const embed of embeds) {
      let translatedDesc: string | null = null;
      if (embed.description && embed.description.trim().length > 0) {
        const text = await translateText(embed.description, targetLanguage);
        translatedDesc = text ?? "[Embed Translation Error]";
        if (!text) translationErrorOccurred = true;
      }
      translated.embeds.push({ original: embed.toJSON(), translatedDesc });
    }

    // 8. Buat Embed Hasil Terjemahan
    const finalEmbeds = translated.embeds.map((embedData) => {
      const newEmbed = new EmbedBuilder(embedData.original); // Salin data embed asli
      if (embedData.translatedDesc) {
        newEmbed.setDescription(embedData.translatedDesc); // Ganti deskripsi jika ada hasil terjemahan
      }
      // Opsi: Tambahkan footer indikasi terjemahan (jika belum ada footer/append)
      const currentFooter = newEmbed.data.footer;
      newEmbed.setFooter({
        text: `${
          currentFooter?.text ? currentFooter.text + " • " : ""
        }Translated to ${targetLanguage}`.substring(0, 2048),
        iconURL: currentFooter?.icon_url ?? GeminiAI.icon_url, // Pertahankan icon asli jika ada, atau gunakan Gemini
      });
      return newEmbed; // Kembalikan EmbedBuilder
    });

    // 9. Buat Tombol Reply using component function
    const buttonRow = createReplyButton(
      interaction.id,
      originalLanguage,
      targetLanguage,
    );

    // 10. Tampilkan Hasil Terjemahan + Tombol
    let finalContent = translated.content || undefined; // Hanya set jika ada isi

    if (
      !finalContent &&
      finalEmbeds.every(
        (e) => !e.data.description || e.data.description.startsWith("["),
      )
    ) {
      // Jika tidak ada konten DAN semua deskripsi embed kosong atau error
      finalContent =
        "No translatable text found or an error occurred during translation.";
      translationErrorOccurred = false; // Reset flag karena ini pesan info, bukan error parsial
    }

    if (translationErrorOccurred) {
      finalContent =
        (finalContent ? finalContent + "\n\n" : "") +
        "⚠️ Some parts could not be translated.";
    }

    // Gunakan editReply dari interaksi awal untuk menampilkan hasil akhir
    let finalReplyMessage: Message;
    try {
      finalReplyMessage = await interaction.editReply({
        content: finalContent,
        embeds: finalEmbeds.map((e) => e.toJSON()), // Konversi EmbedBuilder ke JSON APIEmbed
        components: originalLanguage !== "unknown" ? [buttonRow] : [], // Hanya tambahkan tombol jika bahasa diketahui
      });
    } catch (editError) {
      loggerBot("Failed to edit reply with final translation", true);
      console.error(editError);
      // Coba kirim pesan follow-up jika edit gagal
      try {
        await interaction.followUp({
          content:
            "Failed to display the full translation result in the original message.",
          flags: MessageFlags.Ephemeral,
        });
      } catch {
        loggerBot("Failed to send follow-up error message", true);
      }
      return;
    }

    // Jangan lanjutkan menunggu tombol jika tidak ditampilkan
    if (originalLanguage === "unknown") {
      loggerBot(
        "Original language unknown, not waiting for reply button.",
        false,
      );
      return;
    }

    // 11. Tunggu Klik Tombol Reply
    let buttonInteraction: ButtonInteraction<CacheType>;
    try {
      // Filter uses the updated prefix (ending with ':')
      const buttonCollectorFilter = (i: ButtonInteraction<CacheType>) =>
        i.user.id === interaction.user.id &&
        i.customId.startsWith(TRANSLATE_REPLY_BUTTON_ID_PREFIX);

      // Gunakan awaitMessageComponent pada message yang berisi tombol
      buttonInteraction =
        await finalReplyMessage.awaitMessageComponent<ComponentType.Button>({
          filter: buttonCollectorFilter,
          componentType: ComponentType.Button,
          time: 300_000, // Timeout 5 menit untuk klik tombol reply
        });
    } catch (error) {
      loggerBot("Reply button interaction timed out or failed.", false);
      // Hapus tombol jika waktu habis
      try {
        await interaction.editReply({ components: [] }); // Edit reply asli
      } catch (editError) {
        // Mungkin pesan sudah dihapus atau interaksi sudah tidak valid
        loggerBot("Failed to remove components after button timeout.", true);
      }
      return; // Selesai jika timeout
    }

    // 12. Parse Custom ID Tombol using component function
    const parsedButtonId = parseReplyButtonId(buttonInteraction.customId);

    if (!parsedButtonId) {
      loggerBot(
        `Invalid or unparseable button customId: ${buttonInteraction.customId}`,
        true,
      );
      await buttonInteraction
        .reply({
          content: "Error processing reply button (invalid ID format).",
          flags: MessageFlags.Ephemeral,
        })
        .catch(() => {});
      return;
    }

    const {
      originalLanguage: btnOriginalLanguage,
      targetLanguage: btnTargetLanguage,
    } = parsedButtonId;

    if (btnOriginalLanguage === "unknown") {
      await buttonInteraction
        .reply({
          content:
            "Cannot create reply modal as original language was unknown.",
          flags: MessageFlags.Ephemeral,
        })
        .catch(() => {});
      return;
    }

    const replyModal = createReplyModal(
      buttonInteraction.id,
      btnOriginalLanguage,
      btnTargetLanguage,
    );
    const modalId = replyModal.data.custom_id!;

    try {
      await buttonInteraction.showModal(replyModal);
    } catch (showModalError) {
      loggerBot(`Failed to show reply modal: ${showModalError}`, true);
      await buttonInteraction
        .followUp({
          content: "Sorry, couldn't open the reply composer.",
          flags: MessageFlags.Ephemeral,
        })
        .catch(() => {});
      return;
    }

    let modalSubmitInteraction: ModalSubmitInteraction<CacheType>;
    try {
      const modalCollectorFilter = (i: ModalSubmitInteraction<CacheType>) =>
        i.user.id === interaction.user.id &&
        i.customId.startsWith(TRANSLATE_MODAL_ID_PREFIX) &&
        i.customId === modalId;

      modalSubmitInteraction = await buttonInteraction.awaitModalSubmit({
        filter: modalCollectorFilter,
        time: 300_000,
      });
    } catch {
      return;
    }

    await modalSubmitInteraction
      .deferReply({ flags: MessageFlags.Ephemeral })
      .catch(() => {});

    const replyText = modalSubmitInteraction.fields.getTextInputValue(
      TRANSLATE_MODAL_TEXT_INPUT_ID,
    );
    const parsedModalId = parseReplyModalId(modalSubmitInteraction.customId);

    if (!parsedModalId) {
      await modalSubmitInteraction
        .editReply({
          content:
            "Error processing reply modal submission (invalid ID format).",
        })
        .catch(() => {});
      return;
    }

    const { originalLanguage: modalOriginalLanguage } = parsedModalId;
    const translatedReply = await translateText(
      replyText,
      modalOriginalLanguage,
    );

    if (translatedReply && translatedReply.trim().length > 0) {
      await modalSubmitInteraction.editReply({
        content: `**Your reply translated to ${modalOriginalLanguage}:**\n\`\`\`\n${translatedReply}\n\`\`\`\nCopy the text above to send your message.`,
      });
    } else {
      await modalSubmitInteraction.editReply({
        content:
          "Sorry, I couldn't translate your reply back to the original language.",
      });
    }
  },
};

export default command;
