import type { Collection } from "discord.js";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type {
  ContextCommand,
  ContextMessageCommand,
  ContextUserCommand,
} from "../utils/types";

export async function loadContextCommands(
  dirPath: string,
  collection: Collection<string, ContextCommand>,
): Promise<void> {
  const glob = new Bun.Glob("*/*/*.{ts,js}");
  const entries: string[] = [];
  for await (const rel of glob.scan({ cwd: dirPath })) {
    entries.push(rel);
  }

  await Promise.all(
    entries.map(async (rel) => {
      const [category, folder] = rel.replaceAll("\\", "/").split("/");
      const mod = await import(pathToFileURL(resolve(dirPath, rel)).href);
      const command = (mod.default ?? mod) as
        ContextMessageCommand | ContextUserCommand | undefined;
      if (!command?.data) return;

      command.category = category === "message" ? "message" : "user";
      command.isAdmin = folder === "admin";
      collection.set(command.data.name, command);
    }),
  );
}
