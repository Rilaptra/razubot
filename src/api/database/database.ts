import { ImagenRepo } from "../../database/db";
import { CORS_HEADERS, jsonResponse } from "../../functions/startApiServer";
import { loggerBot } from "../../utils/Utils";

export function handleDatabaseGet(
  method: string,
  id: string,
  req: Request,
): Response {
  const url = new URL(req.url);

  if (method !== "imagen") {
    return jsonResponse({ method, id });
  }

  if (!id) {
    return jsonResponse({ message: "Missing id", code: "BAD_REQUEST" }, 400);
  }

  try {
    const image = ImagenRepo.findById(id);
    if (!image) {
      return jsonResponse(
        { message: "Image not found", code: "NOT_FOUND" },
        404,
      );
    }

    if (url.searchParams.has("fullData")) {
      return jsonResponse(image);
    }

    return new Response(image.image_url, {
      status: 200,
      headers: {
        ...CORS_HEADERS,
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=31536000",
      },
    });
  } catch (error) {
    loggerBot(`Database API error: ${error}`, true);
    return jsonResponse(
      { message: "Internal server error", code: "INTERNAL_SERVER_ERROR" },
      500,
    );
  }
}
