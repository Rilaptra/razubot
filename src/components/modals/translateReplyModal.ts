import {
  ActionRowBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
} from "discord.js";

export const TRANSLATE_MODAL_ID_PREFIX = "tr_modal:"; // Changed underscore to colon
export const TRANSLATE_MODAL_TEXT_INPUT_ID = "reply_text_input";

/**
 * Creates the modal for composing a reply.
 * @param buttonInteractionId - The ID of the button interaction that triggered the modal.
 * @param originalLanguage - The language the reply should be translated *to*.
 * @param targetLanguage - The language the original message was translated *to* (used for placeholder).
 * @returns A ModalBuilder instance.
 */
export function createReplyModal(
  buttonInteractionId: string,
  originalLanguage: string,
  targetLanguage: string
): ModalBuilder {
  // Use colon as separator
  const customId = `${TRANSLATE_MODAL_ID_PREFIX}${buttonInteractionId}:${originalLanguage}:${targetLanguage}`;

  const replyModal = new ModalBuilder()
    .setCustomId(customId)
    .setTitle(`Compose Reply in ${originalLanguage}`);

  const replyTextInput = new TextInputBuilder()
    .setCustomId(TRANSLATE_MODAL_TEXT_INPUT_ID)
    .setLabel(`Your message (will be translated)`)
    .setPlaceholder(
      `Type your reply here (ideally in ${targetLanguage}). It will be translated to ${originalLanguage}...`
    )
    .setStyle(TextInputStyle.Paragraph)
    .setMinLength(1)
    .setMaxLength(1500) // Keep length limit reasonable
    .setRequired(true);

  const modalActionRow = new ActionRowBuilder<TextInputBuilder>().addComponents(
    replyTextInput
  );
  replyModal.addComponents(modalActionRow);

  return replyModal;
}

/**
 * Parses the custom ID of the reply modal to extract language information.
 * @param customId - The custom ID string from the modal submit interaction.
 * @returns An object containing the originalLanguage and targetLanguage, or null if parsing fails.
 */
export function parseReplyModalId(
  customId: string
): { originalLanguage: string; targetLanguage: string } | null {
  const prefix = TRANSLATE_MODAL_ID_PREFIX;
  if (!customId.startsWith(prefix)) {
    return null;
  }

  // Format: tr_modal:buttonInteractionId:originalLang:targetLang
  // Split by ':'
  const parts = customId.substring(prefix.length).split(":");

  if (parts.length !== 3) {
    // Expecting buttonInteractionId, originalLang, targetLang
    console.error(
      `[parseReplyModalId] Invalid parts count: ${parts.length} for ID ${customId}`
    );
    return null;
  }

  // buttonInteractionId is parts[0], originalLanguage is parts[1], targetLanguage is parts[2]
  const buttonInteractionId = parts[0]; // Not strictly needed here, but part of the structure
  const originalLanguage = parts[1];
  const targetLanguage = parts[2];

  if (!buttonInteractionId || !originalLanguage || !targetLanguage) {
    console.error(`[parseReplyModalId] Missing parts for ID ${customId}`);
    return null;
  }

  // No decoding needed based on current creation logic
  return { originalLanguage, targetLanguage };
}
