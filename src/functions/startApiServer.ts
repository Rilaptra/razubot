import { handleGetChannel, handlePostChannel } from "../api/channel/channel";
import { handleDatabaseGet } from "../api/database/database";
import type { CustomClient } from "../utils/types";
import { ansi, loggerBot } from "../utils/Utils";

export const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "Origin, X-Requested-With, Content-Type, Accept, Authorization",
};

export function jsonResponse(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: CORS_HEADERS });
}

function corsPreflight(): Response {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export function startApiServer(
  client: CustomClient,
  apiPort: string | number,
): Bun.Server<undefined> {
  const port = Number(apiPort) || 3000;

  const server = Bun.serve({
    port,
    idleTimeout: 15,
    routes: {
      "/": new Response("API server is running!", { headers: CORS_HEADERS }),
      "/health": () => {
        const mem = process.memoryUsage();
        return jsonResponse({
          status: "ok",
          runtime: `Bun v${Bun.version}`,
          uptimeSec: Math.floor(process.uptime()),
          rssMB: Math.round(mem.rss / 1024 / 1024),
          heapUsedMB: Math.round(mem.heapUsed / 1024 / 1024),
          wsPingMs: client.ws.ping,
        });
      },
      "/api/channel/:id": {
        GET: (req) => handleGetChannel(req.params.id, client),
        POST: (req) => handlePostChannel(req.params.id, req, client),
        OPTIONS: corsPreflight,
      },
      "/api/database": {
        GET: () =>
          jsonResponse(
            { message: "Missing method or id", code: "BAD_REQUEST" },
            400,
          ),
        OPTIONS: corsPreflight,
      },
      "/api/database/:method/:id": {
        GET: (req) => handleDatabaseGet(req.params.method, req.params.id, req),
        OPTIONS: corsPreflight,
      },
    },
    fetch(req) {
      if (req.method === "OPTIONS") return corsPreflight();
      return jsonResponse({ message: "Not found", code: "NOT_FOUND" }, 404);
    },
  });

  loggerBot(
    `${ansi.cyan}Native Bun API server listening on port ${server.port}${ansi.reset}`,
  );
  return server;
}
