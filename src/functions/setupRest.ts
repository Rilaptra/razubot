import { REST, Routes } from "discord.js";
import { MetaRepo } from "../database/db";
import type { CustomClient } from "../utils/types";
import { loggerBot } from "../utils/Utils";

export async function setupRest(
  client: CustomClient,
  token: string,
  clientId: string,
  guildId?: string,
): Promise<void> {
  const slashJson = Array.from(client.slashCommands.values()).map((cmd) =>
    cmd.data.toJSON(),
  );
  const contextJson = Array.from(client.contextCommands.values()).map((cmd) =>
    cmd.data.toJSON(),
  );

  const registerGlobal = Bun.env.REGISTER_GLOBAL !== "false" || !guildId;
  const route = registerGlobal
    ? Routes.applicationCommands(clientId)
    : Routes.applicationGuildCommands(clientId, guildId!);

  const payload = [...slashJson, ...contextJson];
  const hash = new Bun.CryptoHasher("sha256")
    .update(`${route}:${JSON.stringify(payload)}`)
    .digest("hex");

  if (
    Bun.env.FORCE_REGISTER !== "true" &&
    MetaRepo.get("commands_hash") === hash
  ) {
    loggerBot(
      `Skipped Discord command sync (${payload.length} commands unchanged).`,
    );
    return;
  }

  const rest = new REST({ version: "10" }).setToken(token);
  loggerBot(`Syncing ${payload.length} application commands...`);

  try {
    let entryPoint: unknown[] = [];
    if (registerGlobal) {
      const existing = (await rest.get(route).catch(() => [])) as Array<{
        name?: string;
      }>;
      entryPoint = existing.filter((cmd) => cmd.name === "launch");
    }

    await rest.put(route, { body: [...payload, ...entryPoint] });
    MetaRepo.set("commands_hash", hash);
    loggerBot(
      `Successfully registered ${payload.length} application commands.`,
    );
  } catch (error) {
    loggerBot(`Error registering application commands: ${error}`, true);
  }
}
