import { GoogleGenAI, Modality, type Part } from "@google/genai";
import type { Message } from "discord.js";
import { loggerBot } from "../utils/Utils";

export const GeminiAI = {
  icon_url:
    "https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/gemini-color.png",
  model: {
    fast: Bun.env.GEMINI_FAST_MODEL || "gemini-3.5-flash-lite",
    chat: Bun.env.GEMINI_MODEL || "gemini-3.8-flash",
    image: Bun.env.GEMINI_IMAGE_MODEL || "gemini-3.1-flash-image",
  },
} as const;

const MAX_ATTACHMENTS = 4;
const MAX_MEDIA_BYTES = 8 * 1024 * 1024;
const FETCH_TIMEOUT_MS = 15_000;

let genAIClient: GoogleGenAI | null = null;
let cachedInstruction: string | null = null;

export function getGenAI(): GoogleGenAI {
  const apiKey = Bun.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }
  if (!genAIClient) {
    genAIClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        apiVersion: Bun.env.GEMINI_API_VERSION || "v1beta",
      },
    });
  }
  return genAIClient;
}

export async function getSystemInstruction(): Promise<string> {
  if (cachedInstruction !== null) return cachedInstruction;
  const instructionUrl = new URL("../utils/instruction.md", import.meta.url);
  cachedInstruction = await Bun.file(instructionUrl).text();
  return cachedInstruction;
}

export function clearGeminiCache(): void {
  cachedInstruction = null;
}

export async function fetchMediaParts(
  message: Message<true>,
  depth = 0,
): Promise<Part[]> {
  if (message.attachments.size === 0) {
    if (depth === 0 && message.reference?.messageId) {
      const ref = await message.channel.messages
        .fetch(message.reference.messageId)
        .catch(() => null);
      if (ref) return fetchMediaParts(ref as Message<true>, 1);
    }
    return [];
  }

  const parts: Part[] = [];
  for (const attachment of message.attachments.values()) {
    if (parts.length >= MAX_ATTACHMENTS) break;
    if (attachment.size > MAX_MEDIA_BYTES) {
      loggerBot(
        `Skipping attachment "${attachment.name}" (${attachment.size} bytes > limit)`,
        true,
      );
      continue;
    }

    try {
      const res = await fetch(attachment.url, {
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      if (!res.ok) continue;

      const bytes = await res.arrayBuffer();
      if (bytes.byteLength > MAX_MEDIA_BYTES) continue;

      parts.push({
        inlineData: {
          data: Buffer.from(bytes).toString("base64"),
          mimeType:
            attachment.contentType ||
            res.headers.get("content-type")?.split(";")[0] ||
            "application/octet-stream",
        },
      });
    } catch (error) {
      loggerBot(
        `Error fetching attachment "${attachment.name}": ${error}`,
        true,
      );
    }
  }

  return parts;
}

export async function generateText(
  prompt: string,
  mediaParts: Part[] = [],
  options?: {
    model?: string;
    systemInstruction?: string;
    useDefaultInstruction?: boolean;
  },
): Promise<{ text: string; totalTokens?: number }> {
  const ai = getGenAI();
  const systemInstruction =
    options?.systemInstruction ??
    (options?.useDefaultInstruction ? await getSystemInstruction() : undefined);

  const response = await ai.models.generateContent({
    model: options?.model ?? GeminiAI.model.chat,
    contents: [prompt, ...mediaParts],
    config: systemInstruction ? { systemInstruction } : undefined,
  });

  const parts = response.candidates?.[0]?.content?.parts ?? [];
  const text = parts
    .filter((part) => !part.thought && typeof part.text === "string")
    .map((part) => part.text ?? "")
    .join("")
    .trim();

  return {
    text: text || response.text?.trim() || "",
    totalTokens: response.usageMetadata?.totalTokenCount,
  };
}

export async function streamMultimodal(
  prompt: string,
  mediaParts: Part[] = [],
) {
  const ai = getGenAI();
  return ai.models.generateContentStream({
    model: GeminiAI.model.image,
    contents: [prompt, ...mediaParts],
    config: {
      responseModalities: [Modality.TEXT, Modality.IMAGE],
    },
  });
}

export async function editImage(
  imageUrl: string,
  prompt: string,
): Promise<{ data: string; mimeType: string } | null> {
  try {
    const res = await fetch(imageUrl, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) {
      loggerBot(`Failed to download source image: HTTP ${res.status}`, true);
      return null;
    }

    const bytes = await res.arrayBuffer();
    if (bytes.byteLength > MAX_MEDIA_BYTES) {
      loggerBot("Source image exceeds maximum size limit (8MB).", true);
      return null;
    }

    const mimeType =
      res.headers.get("content-type")?.split(";")[0] || "image/png";

    const ai = getGenAI();
    const response = await ai.models.generateContent({
      model: GeminiAI.model.image,
      contents: [
        `You are an expert AI image editor. Respond only with the edited image based on this prompt: ${prompt}`,
        {
          inlineData: {
            data: Buffer.from(bytes).toString("base64"),
            mimeType,
          },
        },
      ],
      config: {
        responseModalities: [Modality.IMAGE, Modality.TEXT],
      },
    });

    const parts = response.candidates?.[0]?.content?.parts ?? [];
    const imagePart = parts.find(
      (part) => !part.thought && Boolean(part.inlineData?.data),
    );
    if (!imagePart?.inlineData?.data) {
      loggerBot("No inline image data found in Gemini response.", true);
      return null;
    }

    return {
      data: imagePart.inlineData.data,
      mimeType: imagePart.inlineData.mimeType || "image/png",
    };
  } catch (error) {
    loggerBot(`Error generating edited image: ${error}`, true);
    return null;
  }
}

export async function detectLanguage(text: string): Promise<string> {
  try {
    const { text: detected } = await generateText(text.substring(0, 300), [], {
      model: GeminiAI.model.fast,
      systemInstruction:
        "Detect the language of the following text. Respond ONLY with the name of the language in English (e.g., 'English', 'Japanese', 'Indonesian'). If unsure or multiple languages, respond with 'unknown'.",
    });

    const cleaned = detected.trim();
    if (!cleaned || cleaned.toLowerCase() === "unknown") return "unknown";
    return cleaned.split(/\s+/)[0] || "unknown";
  } catch (error) {
    loggerBot(`Language detection error: ${error}`, true);
    return "unknown";
  }
}

export async function translateText(
  text: string,
  targetLanguage: string,
): Promise<string | null> {
  if (!text.trim()) return "";
  try {
    const { text: translated } = await generateText(text, [], {
      model: GeminiAI.model.fast,
      systemInstruction: `You are an expert translator. Translate the following text to ${targetLanguage}. Respond ONLY with the translated text, preserving original formatting when possible. Do not add explanations or introductions. If the input is empty, respond with an empty string.`,
    });
    return translated || null;
  } catch (error) {
    loggerBot(`Translation error (${targetLanguage}): ${error}`, true);
    return null;
  }
}
