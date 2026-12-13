import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

import { type Collection, PermissionFlagsBits } from "discord.js";

type LoadableCommand = {
  category?: string;
  isAdmin?: boolean;
  requiredPermissions?: unknown;
  permissions?: unknown[];
  name?: string;
  data?: { name: string };
};

export async function loadCommands<T>(
  dirPath: string,
  clientCollection: Collection<string, T>,
  category?: string,
  isAdmin?: boolean,
): Promise<void> {
  const glob = new Bun.Glob("*/*.{ts,js}");
  const entries: string[] = [];
  for await (const rel of glob.scan({ cwd: dirPath })) {
    entries.push(rel);
  }

  await Promise.all(
    entries.map(async (rel) => {
      const normalized = rel.replaceAll("\\", "/");
      const folder = normalized.split("/")[0];
      const mod = await import(pathToFileURL(resolve(dirPath, rel)).href);
      const command = (mod.default ?? mod) as (T & LoadableCommand) | undefined;
      if (!command) return;

      if (category && !command.category) command.category = category;
      if (isAdmin !== undefined) command.isAdmin = isAdmin;
      if (folder === "admin") {
        if (!command.requiredPermissions && !command.permissions?.length) {
          command.requiredPermissions = PermissionFlagsBits.Administrator;
        }
        command.isAdmin = true;
        command.category = "admin";
      }

      if (command.name) clientCollection.set(command.name, command);
      if (command.data?.name) clientCollection.set(command.data.name, command);
    }),
  );
}
