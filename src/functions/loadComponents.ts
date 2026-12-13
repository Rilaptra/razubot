import type { Collection } from "discord.js";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

export async function loadComponents<T>(
  dirPath: string,
  clientCollection: Collection<string, T>,
  componentType: "buttons" | "selectMenus",
): Promise<void> {
  const targetDir = resolve(dirPath, componentType);
  const glob = new Bun.Glob("*.{ts,js}");
  const files: string[] = [];
  for await (const file of glob.scan({ cwd: targetDir })) {
    files.push(file);
  }

  await Promise.all(
    files.map(async (file) => {
      const mod = await import(pathToFileURL(resolve(targetDir, file)).href);
      const component = mod.default as
        (T & { customId?: string; execute?: unknown }) | undefined;
      if (component?.customId && typeof component.execute === "function") {
        clientCollection.set(component.customId, component);
      }
    }),
  );
}
