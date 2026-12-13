import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from "discord.js";

export const TRANSLATE_REPLY_BUTTON_ID_PREFIX = "tr_reply:"; // Changed underscore to colon

/**
 * Creates the action row containing the "Reply" button.
 * @param interactionId - The ID of the initial interaction.
 * @param originalLanguage - The detected original language.
 * @param targetLanguage - The selected target language.
 * @returns An ActionRowBuilder containing the ButtonBuilder.
 */
export function createReplyButton(
  interactionId: string,
  originalLanguage: string,
  targetLanguage: string,
): ActionRowBuilder<ButtonBuilder> {
  // Use colon as separator for consistency and easier parsing if needed elsewhere.
  const customId = `${TRANSLATE_REPLY_BUTTON_ID_PREFIX}${interactionId}:${originalLanguage}:${targetLanguage}`;

  const replyButton = new ButtonBuilder()
    .setCustomId(customId)
    .setLabel(
      `Reply in ${
        originalLanguage === "unknown" ? "Original" : originalLanguage
      }`,
    )
    .setStyle(ButtonStyle.Secondary)
    .setDisabled(originalLanguage === "unknown"); // Disable if original language wasn't detected

  return new ActionRowBuilder<ButtonBuilder>().addComponents(replyButton);
}

/**
 * Parses the custom ID of the reply button to extract language information.
 * @param customId - The custom ID string from the button interaction.
 * @returns An object containing the originalLanguage and targetLanguage, or null if parsing fails.
 */
export function parseReplyButtonId(
  customId: string,
): { originalLanguage: string; targetLanguage: string } | null {
  const prefix = TRANSLATE_REPLY_BUTTON_ID_PREFIX;
  if (!customId.startsWith(prefix)) {
    return null;
  }

  // Format: tr_reply:interactionId:originalLang:targetLang
  // Split by ':'
  const parts = customId.substring(prefix.length).split(":");

  if (parts.length !== 3) {
    // Expecting exactly interactionId, originalLang, targetLang after the prefix
    console.error(
      `[parseReplyButtonId] Invalid parts count: ${parts.length} for ID ${customId}`,
    );
    return null;
  }

  // interactionId is parts[0], originalLanguage is parts[1], targetLanguage is parts[2]
  const interactionId = parts[0]; // We don't actually need this here, but it's part of the structure
  const originalLanguage = parts[1];
  const targetLanguage = parts[2];

  // Basic validation
  if (!interactionId || !originalLanguage || !targetLanguage) {
    console.error(`[parseReplyButtonId] Missing parts for ID ${customId}`);
    return null;
  }

  // No need to decodeURIComponent here as we didn't encode it that way.
  return { originalLanguage, targetLanguage };
}
