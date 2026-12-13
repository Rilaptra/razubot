import type { APIEmbed, MessageCreateOptions } from "discord.js";
import { jsonResponse } from "../../functions/startApiServer";
import type { CustomClient } from "../../utils/types";
import { loggerBot } from "../../utils/Utils";

export async function handleGetChannel(
  id: string,
  client: CustomClient,
): Promise<Response> {
  const channel = await client.channels.fetch(id).catch(() => null);
  if (!channel) {
    return jsonResponse(
      { message: "Channel not found", code: "NOT_FOUND" },
      404,
    );
  }
  return jsonResponse({ channel });
}

interface ChannelPostBody extends Omit<MessageCreateOptions, "embeds"> {
  embeds?: Array<Omit<APIEmbed, "color"> & { color?: string | number }>;
}

export async function handlePostChannel(
  id: string,
  req: Request,
  client: CustomClient,
): Promise<Response> {
  const secret = Bun.env.API_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    return jsonResponse({ message: "Unauthorized", code: "UNAUTHORIZED" }, 401);
  }

  const channel = await client.channels.fetch(id).catch(() => null);
  if (!channel) {
    return jsonResponse(
      { message: "Channel not found", code: "NOT_FOUND" },
      404,
    );
  }

  if (!channel.isSendable()) {
    return jsonResponse(
      { message: "Channel is not sendable", code: "BAD_REQUEST" },
      400,
    );
  }

  let body: ChannelPostBody;
  try {
    body = (await req.json()) as ChannelPostBody;
  } catch {
    return jsonResponse(
      { message: "Invalid JSON payload", code: "BAD_REQUEST" },
      400,
    );
  }

  if (!Array.isArray(body?.embeds) || body.embeds.length === 0) {
    return jsonResponse(
      { message: "Missing embeds", code: "MISSING_EMBEDS" },
      400,
    );
  }

  try {
    const embeds: APIEmbed[] = body.embeds.map((embed) => {
      let parsedColor: number | undefined;
      if (typeof embed.color === "number") {
        parsedColor = embed.color;
      } else if (typeof embed.color === "string") {
        parsedColor =
          Bun.color(embed.color, "number") ??
          Number.parseInt(embed.color.replace("#", ""), 16);
      }
      return {
        ...embed,
        color: Number.isNaN(parsedColor) ? undefined : parsedColor,
      };
    });

    await channel.send({ ...body, embeds });
    return jsonResponse({ message: "Success" }, 200);
  } catch (error) {
    loggerBot(`Failed to send API message: ${error}`, true);
    return jsonResponse(
      { message: "Failed to send message", code: "INTERNAL_SERVER_ERROR" },
      500,
    );
  }
}
