import "dotenv/config";
import * as DiscordRPC from "discord-rpc";
import { colorANSI, loggerBot } from "./utils/Utils";

// Initialize RPC with Websocket
const rpc = new DiscordRPC.Client({ transport: "ipc" });

// Detail aktivitas
const setActivity = () => {
  if (!rpc) return;

  rpc.setActivity({
    details: "Hi! I'm Erzy.sh",
    state: "Playing with her...",
    startTimestamp: new Date(),
    instance: false,
    largeImageKey:
      "https://cdn.discordapp.com/icons/1110517120074256434/041780514a8b19f7a2472a43127ac9f5.webp",
    largeImageText: "Erzy.sh Server",

    buttons: [
      {
        label: "Discord Server",
        url: "https://discord.gg/Wy4XYcTcSP",
      },
      {
        label: "Website",
        url: "https://eshmarket.vercel.app/",
      },
    ],
  });
};

// Login to Discord RPC
rpc.on("ready", () => {
  loggerBot(
    "RPC connected successfully! (Websocket)",
    false,
    colorANSI.FG_BRIGHT_CYAN
  );
  setActivity();

  // Update activity every 15 seconds
  setInterval(() => {
    setActivity();
  }, 15000);
});

if (!process.env.RPC_CLIENT_ID) {
  loggerBot("RPC_CLIENT_ID tidak ditemukan!", true, colorANSI.FG_BRIGHT_RED);
  process.exit(1);
}
rpc
  .login({ clientId: process.env.RPC_CLIENT_ID })
  .then(() => loggerBot("RPC Login Success!", false, colorANSI.FG_BRIGHT_GREEN))
  .catch((err) => {
    loggerBot(`Login Failed: ${err}`, true, colorANSI.FG_BRIGHT_RED);
  });
