import {
  ActionRowBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} from "discord.js";

// Daftar bahasa untuk select menu (Label: Nama, Value: Nama Bahasa untuk AI)
// Keeping this list here for now, but it could be moved to a shared constants file later if needed.
const supportedLanguages = [
  { label: "Indonesian", value: "Indonesian" },
  { label: "English", value: "English" },
  { label: "Japanese", value: "Japanese" },
  { label: "Korean", value: "Korean" },
  { label: "Spanish", value: "Spanish" },
  { label: "French", value: "French" },
  { label: "German", value: "German" },
  { label: "Arabic", value: "Arabic" },
  { label: "Russian", value: "Russian" },
  { label: "Chinese (Simplified)", value: "Chinese Simplified" },
  // Tambahkan bahasa lain sesuai kebutuhan
];

export const TRANSLATE_SELECT_ID_PREFIX = "translate_select:"; // Changed underscore to colon

/**
 * Creates the action row containing the language selection menu.
 * @param interactionId - The ID of the initial interaction to ensure a unique custom ID.
 * @param originalLanguage - The detected original language (used for potential filtering, though currently unused).
 * @returns An ActionRowBuilder containing the StringSelectMenuBuilder.
 */
export function createLanguageSelectMenu(
  interactionId: string,
  originalLanguage: string, // Parameter kept for potential future use (e.g., filtering)
): ActionRowBuilder<StringSelectMenuBuilder> {
  // Use colon as separator
  const customId = `${TRANSLATE_SELECT_ID_PREFIX}${interactionId}`;

  const languageSelectMenu = new StringSelectMenuBuilder()
    .setCustomId(customId)
    .setPlaceholder("Select target language")
    .addOptions(
      supportedLanguages
        // Opsi: Sembunyikan bahasa asli dari target (uncomment if needed)
        // .filter(lang => lang.value.toLowerCase() !== originalLanguage.toLowerCase())
        .map((lang) =>
          new StringSelectMenuOptionBuilder()
            .setLabel(lang.label)
            .setValue(lang.value),
        ),
    );

  return new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
    languageSelectMenu,
  );
}
