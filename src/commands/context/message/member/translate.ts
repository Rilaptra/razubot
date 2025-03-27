import {
  ContextMenuCommandBuilder,
  EmbedBuilder,
  StringSelectMenuBuilder,
  ActionRowBuilder,
  CacheType,
  ComponentType, // <-- Import ComponentType
  InteractionResponse,
  MessageContextMenuCommandInteraction,
  StringSelectMenuInteraction,
  ButtonInteraction,
  ModalSubmitInteraction,
  APIEmbed,
  Message,
} from "discord.js";
import { ContextMessageCommand, CustomClient } from "../../../../utils/types";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { GeminiAI, loggerBot } from "../../../../utils/Utils";
import {
  createLanguageSelectMenu,
  TRANSLATE_SELECT_ID_PREFIX,
} from "../../../../components/selectMenus/translateLanguageSelect";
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

export = {
  data: new ContextMenuCommandBuilder()
    .setName("Translate")
    .setType(3) // MESSAGE type
    .setIntegrationTypes(0, 1) // Guild, User Installs
    .setContexts(0, 1, 2), // Guild, Bot DM, Private Channel
  execute: async (
    interaction: MessageContextMenuCommandInteraction, // Type yang lebih spesifik
    _client: CustomClient // Client mungkin diperlukan untuk handler terpusat
  ) => {
    // 1. Defer Reply (Ephemeral)
    let initialReply: InteractionResponse<boolean>;
    try {
      initialReply = await interaction.deferReply({ ephemeral: true });
    } catch (error) {
      loggerBot("Failed to defer reply for translation", true);
      console.error(error);
      // Tidak bisa mengirim pesan error jika defer gagal total
      return;
    }

    // 2. Validasi API Key
    if (!process.env.GEMINI_API_KEY) {
      try {
        await interaction.editReply({
          content:
            "Configuration error: GEMINI_API_KEY is not set. Please contact the bot owner.",
        });
      } catch (editError) {
        loggerBot("Failed to edit reply for API key error", true);
      }
      return;
    }

    const targetMessage = interaction.targetMessage;
    const { content, embeds } = targetMessage;
    const textToDetect = content || embeds?.[0]?.description || "";

    if (!textToDetect) {
      try {
        await interaction.editReply({
          content: "This message doesn't contain any text to translate.",
        });
      } catch (editError) {
        loggerBot("Failed to edit reply for no text error", true);
      }
      return;
    }

    const genai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
    let originalLanguage = "unknown";

    // 3. Deteksi Bahasa Asli
    try {
      loggerBot(
        `Attempting language detection for: "${textToDetect.substring(0, 50)}"`
      );
      const detectionModel = genai.getGenerativeModel({
        model: GeminiAI.model.flash, // Model cepat cocok untuk deteksi
        systemInstruction:
          "Detect the language of the following text. Respond ONLY with the name of the language in English (e.g., 'English', 'Japanese', 'Indonesian'). If unsure or multiple languages, respond with 'unknown'.",
      });
      // Batasi panjang teks untuk deteksi agar lebih efisien & hemat token
      const detectionResult = await detectionModel.generateContent(
        textToDetect.substring(0, 300)
      );
      const detectedLangText =
        detectionResult.response.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

      if (
        detectedLangText &&
        detectedLangText.toLowerCase() !== "unknown" &&
        !detectedLangText.includes(" ")
      ) {
        // Ambil kata pertama jika ada lebih dari satu (misal "Brazilian Portuguese" -> "Portuguese") - sesuaikan jika perlu
        originalLanguage = detectedLangText.split(" ")[0];
        loggerBot(`Detected language: ${originalLanguage}`);
      } else {
        loggerBot(
          `Language detection failed or returned 'unknown'. Response: "${detectedLangText}"`,
          true
        );
        originalLanguage = "unknown"; // Pastikan tetap unknown
      }
    } catch (error) {
      loggerBot("Error during language detection API call:", true);
      console.error(error);
      // Tidak fatal, bisa dilanjutkan dengan 'unknown'
      originalLanguage = "unknown";
    }

    // 4. Buat Select Menu using component function
    const selectRow = createLanguageSelectMenu(
      interaction.id,
      originalLanguage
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

    // 7. Lakukan Terjemahan ke Bahasa Target
    const translationModel = genai.getGenerativeModel({
      model: GeminiAI.model.flash, // Gunakan model sesuai kebutuhan
      systemInstruction: `You are an expert translator. Translate the following text to ${targetLanguage}. Respond ONLY with the translated text, maintaining the original structure or format if possible. Do not add any extra explanations, introductions, or formatting unless it was part of the original text. If the input is empty or just whitespace, respond with an empty string.`,
    });

    const translated = {
      content: "",
      embeds: [] as { original: APIEmbed; translatedDesc: string | null }[],
    };
    let translationErrorOccurred = false;

    // Terjemahkan Konten Utama
    if (content && content.trim().length > 0) {
      // Hanya terjemahkan jika ada konten non-whitespace
      try {
        loggerBot(`Translating content to ${targetLanguage}...`);
        const contentResult = await translationModel.generateContent(content);
        const text =
          contentResult.response.candidates?.[0]?.content?.parts?.[0]?.text;
        translated.content = text ?? "[Content Translation Error]";
        if (!text) translationErrorOccurred = true;
      } catch (error) {
        loggerBot("Error translating content:", true);
        console.error(error);
        translated.content = "[Content Translation Error]";
        translationErrorOccurred = true;
      }
    }

    // Terjemahkan Deskripsi Embed
    if (embeds.length > 0) {
      loggerBot(
        `Translating ${embeds.length} embed(s) to ${targetLanguage}...`
      );
      for (const [index, embed] of embeds.entries()) {
        let translatedDesc: string | null = null;
        // Hanya terjemahkan jika ada deskripsi non-whitespace
        if (embed.description && embed.description.trim().length > 0) {
          try {
            loggerBot(`Translating embed ${index + 1} description...`);
            const embedResult = await translationModel.generateContent(
              embed.description
            );
            const text =
              embedResult.response.candidates?.[0]?.content?.parts?.[0]?.text;
            translatedDesc = text ?? "[Embed Translation Error]";
            if (!text) translationErrorOccurred = true;
          } catch (error) {
            loggerBot(
              `Error translating embed ${index + 1} description:`,
              true
            );
            console.error(error);
            translatedDesc = "[Embed Translation Error]";
            translationErrorOccurred = true;
          }
        }
        // Simpan embed asli dan deskripsi terjemahan (atau null jika tidak diterjemahkan)
        translated.embeds.push({ original: embed.toJSON(), translatedDesc });
      }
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
      targetLanguage
    );

    // 10. Tampilkan Hasil Terjemahan + Tombol
    let finalContent = translated.content || undefined; // Hanya set jika ada isi

    if (
      !finalContent &&
      finalEmbeds.every(
        (e) => !e.data.description || e.data.description.startsWith("[")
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
          ephemeral: true,
        });
      } catch (followUpError) {
        loggerBot("Failed to send follow-up error message", true);
      }
      return;
    }

    // Jangan lanjutkan menunggu tombol jika tidak ditampilkan
    if (originalLanguage === "unknown") {
      loggerBot(
        "Original language unknown, not waiting for reply button.",
        false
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
        true
      );
      try {
        await buttonInteraction.reply({
          content: "Error processing reply button (invalid ID format).",
          ephemeral: true,
        });
      } catch (replyError) {
        loggerBot("Failed to reply to invalid button ID interaction", true);
      }
      return;
    }

    const {
      originalLanguage: btnOriginalLanguage,
      targetLanguage: btnTargetLanguage,
    } = parsedButtonId;

    if (btnOriginalLanguage === "unknown") {
      // Ini seharusnya tidak terjadi karena tombol dinonaktifkan, tapi cek lagi
      loggerBot("Reply button clicked but original language is unknown.", true);
      try {
        await buttonInteraction.reply({
          content:
            "Cannot create reply modal as original language was unknown.",
          ephemeral: true,
        });
      } catch (replyError) {
        loggerBot("Failed to reply to unknown original language button", true);
      }
      return;
    }

    // 13. Buat dan Tampilkan Modal using component function
    const replyModal = createReplyModal(
      buttonInteraction.id, // Use button interaction ID for modal uniqueness
      btnOriginalLanguage,
      btnTargetLanguage
    );
    const modalId = replyModal.data.custom_id!; // Get the generated custom ID

    try {
      await buttonInteraction.showModal(replyModal);
    } catch (showModalError) {
      loggerBot("Failed to show reply modal", true);
      console.error(showModalError);
      // Mungkin interaksi tombol sudah terlalu lama
      try {
        await buttonInteraction.followUp({
          content: "Sorry, couldn't open the reply composer.",
          ephemeral: true,
        });
      } catch (followUpError) {
        loggerBot(
          "Failed to send follow-up error for modal show failure",
          true
        );
      }
      return;
    }

    // 14. Tunggu Submit Modal
    let modalSubmitInteraction: ModalSubmitInteraction<CacheType>;
    try {
      // Filter uses the updated prefix (ending with ':')
      const modalCollectorFilter = (i: ModalSubmitInteraction<CacheType>) =>
        i.user.id === interaction.user.id &&
        i.customId.startsWith(TRANSLATE_MODAL_ID_PREFIX) &&
        i.customId === modalId;

      // Gunakan awaitModalSubmit dari interaksi TOMBOL
      modalSubmitInteraction = await buttonInteraction.awaitModalSubmit({
        filter: modalCollectorFilter,
        time: 300_000, // Timeout 5 menit untuk mengisi modal
      });
    } catch (error) {
      loggerBot("Reply modal submission timed out or failed.", false);
      // Tidak perlu balas karena modal hilang sendiri / user cancel
      return;
    }

    // Beri tahu user bahwa sedang diproses
    try {
      await modalSubmitInteraction.deferReply({ ephemeral: true });
    } catch (deferError) {
      loggerBot("Failed to defer modal submission reply", true);
      // Tetap lanjutkan proses terjemahan
    }

    // 15. Proses Teks dari Modal dan Terjemahkan Balik
    const replyText = modalSubmitInteraction.fields.getTextInputValue(
      TRANSLATE_MODAL_TEXT_INPUT_ID // Use constant for input ID
    );

    // Parse modal ID using component function
    const parsedModalId = parseReplyModalId(modalSubmitInteraction.customId);

    if (!parsedModalId) {
      loggerBot(
        `Invalid or unparseable modal customId: ${modalSubmitInteraction.customId}`,
        true
      );
      try {
        await modalSubmitInteraction.editReply({
          content:
            "Error processing reply modal submission (invalid ID format).",
        });
      } catch (replyError) {
        loggerBot("Failed to edit reply for invalid modal ID", true);
      }
      return;
    }

    // We only need the original language to translate *to*
    const { originalLanguage: modalOriginalLanguage } = parsedModalId;

    // Model untuk terjemahan balik
    const reverseTranslationModel = genai.getGenerativeModel({
      model: GeminiAI.model.flash,
      // Instruksi lebih fleksibel: terjemahkan ke bahasa target, biarkan AI mendeteksi bahasa input
      systemInstruction: `You are an expert translator. Translate the following text into ${modalOriginalLanguage}. Respond ONLY with the translated text. Do not add any extra information, explanations, or introductions. If the input is empty, respond with an empty string.`,
    });

    try {
      loggerBot(
        `Translating reply from user input to ${modalOriginalLanguage}...`
      );
      const reverseResult = await reverseTranslationModel.generateContent(
        replyText
      );
      const translatedReply =
        reverseResult.response.candidates?.[0]?.content?.parts?.[0]?.text;

      if (translatedReply && translatedReply.trim().length > 0) {
        // 16. Tampilkan Hasil Terjemahan Balik (Edit reply modal)
        await modalSubmitInteraction.editReply({
          content: `**Your reply translated to ${modalOriginalLanguage}:**\n\`\`\`\n${translatedReply}\n\`\`\`\nCopy the text above to send your message.`,
          // Ephemeral sudah diatur saat defer
        });
      } else {
        await modalSubmitInteraction.editReply({
          content:
            "Sorry, I couldn't translate your reply back to the original language. The result was empty or invalid.",
        });
      }
    } catch (error) {
      loggerBot("Error translating reply back:", true);
      console.error(error);
      try {
        await modalSubmitInteraction.editReply({
          content: "An error occurred while translating your reply.",
        });
      } catch (editError) {
        loggerBot("Failed to edit reply for reverse translation error", true);
      }
    }
  },
} as ContextMessageCommand; // Pastikan type assertion ini benar
