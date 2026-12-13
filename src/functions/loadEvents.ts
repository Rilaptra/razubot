import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

import type { CustomClient } from "../utils/types";

export async function loadEvents(client: CustomClient): Promise<void> {
  const eventsPath = resolve(import.meta.dir, "../events");
  const glob = new Bun.Glob("*.{ts,js}");
  const files: string[] = [];
  for await (const file of glob.scan({ cwd: eventsPath })) {
    files.push(file);
  }

  await Promise.all(
    files.map(async (file) => {
      const mod = await import(pathToFileURL(resolve(eventsPath, file)).href);
      if (typeof mod.default === "function") {
        mod.default(client);
      }
    }),
  );
}
