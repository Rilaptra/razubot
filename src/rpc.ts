import { createConnection, type Socket } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loggerBot } from "./utils/Utils";

function encodeFrame(opcode: number, payload: unknown): Buffer {
  const data = Buffer.from(JSON.stringify(payload), "utf8");
  const header = Buffer.allocUnsafe(8);
  header.writeInt32LE(opcode, 0);
  header.writeInt32LE(data.length, 4);
  return Buffer.concat([header, data]);
}

function getIpcPath(index = 0): string {
  if (process.platform === "win32") {
    return `\\\\?\\pipe\\discord-ipc-${index}`;
  }
  const base =
    Bun.env.XDG_RUNTIME_DIR ||
    Bun.env.TMPDIR ||
    Bun.env.TMP ||
    Bun.env.TEMP ||
    tmpdir();
  return join(base, `discord-ipc-${index}`);
}

export function startRpc(): () => void {
  const clientId = Bun.env.RPC_CLIENT_ID;
  if (!clientId || clientId === "YOUR_CLIENT_ID_HERE") {
    return () => {};
  }

  let socket: Socket | null = null;
  try {
    socket = createConnection(getIpcPath(0));
  } catch {
    return () => {};
  }

  socket.on("connect", () => {
    socket?.write(encodeFrame(0, { v: 1, client_id: clientId }));
  });

  socket.once("data", () => {
    socket?.write(
      encodeFrame(1, {
        cmd: "SET_ACTIVITY",
        args: {
          pid: process.pid,
          activity: {
            details: "Hi! I'm Erzy.sh",
            state: "Powered by Bun",
            timestamps: { start: Math.floor(Date.now() / 1000) },
            assets: {
              large_image:
                "https://cdn.discordapp.com/icons/1110517120074256434/041780514a8b19f7a2472a43127ac9f5.webp",
              large_text: "Erzy.sh Server",
            },
            buttons: [
              { label: "Discord Server", url: "https://discord.gg/Wy4XYcTcSP" },
              { label: "Website", url: "https://erzysh.vercel.app/" },
            ],
          },
        },
        nonce: Bun.randomUUIDv7(),
      }),
    );
    loggerBot("Discord RPC activity updated.");
  });

  socket.on("error", () => {
    // Non-fatal: Discord desktop client may not be running in headless daemon environments
    socket?.destroy();
    socket = null;
  });

  return () => {
    socket?.destroy();
    socket = null;
  };
}
