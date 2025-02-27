import { Collection } from "discord.js";
import * as fs from "fs";

export async function loadComponents<T>(
  dirPath: string,
  clientCollection: Collection<string, T>,
  componentType: "buttons" | "selectMenus"
) {
  const folders = fs.readdirSync(dirPath);
  for (const folder of folders) {
    const componentFiles = fs
      .readdirSync(`${dirPath}/${folder}`)
      .filter((file) => file.endsWith(".ts"));
    for (const file of componentFiles) {
      const component = require(`../.${dirPath}/${folder}/${file}`) as T & {
        customId: string;
      };
      if (component) {
        clientCollection.set(component.customId, component);
      }
    }
  }
}
