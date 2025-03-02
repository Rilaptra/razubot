import { Collection } from "discord.js";
import * as fs from "fs";

export async function loadCommands<T>(
  dirPath: string,
  clientCollection: Collection<string, T>,
  category?: string,
  isAdmin?: boolean
) {
  const folders = fs.readdirSync(dirPath);
  for (const folder of folders) {
    const commandFiles = fs.readdirSync(`${dirPath}/${folder}`);
    for (const file of commandFiles) {
      const command = require(`../.${dirPath}/${folder}/${file}`) as T & {
        category?: string;
        isAdmin?: boolean;
        requiredPermissions?: string;
        name?: string;
        data?: { name: string };
      };
      if (command) {
        if (category) command.category = category;
        if (isAdmin !== undefined) command.isAdmin = isAdmin;
        if (folder == "admin") {
          command.requiredPermissions = "Administrator";
          command.isAdmin = true;
          command.category = "admin";
        }
        if (command.name) clientCollection.set(command.name, command);
        if (command.data?.name)
          clientCollection.set(command.data.name, command);
      }
    }
  }
}
