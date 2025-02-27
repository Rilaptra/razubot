import * as fs from "node:fs";
import {
  ContextCommand,
  ContextMessageCommand,
  ContextUserCommand,
} from "./../utils/types";
import { Collection } from "discord.js";

export function loadContextCommands(
  path: string,
  collection: Collection<string, ContextCommand>
) {
  const contextCommandCategory = fs.readdirSync(path);
  for (const category of contextCommandCategory) {
    const commandFolders = fs.readdirSync(`${path}/${category}`);
    for (const folder of commandFolders) {
      const commandFiles = fs.readdirSync(`${path}/${category}/${folder}`);
      for (const file of commandFiles) {
        const command =
          require(`./../commands/context/${category}/${folder}/${file}`) as
            | ContextMessageCommand
            | ContextUserCommand;
        command.category = category == "message" ? "message" : "user";
        command.isAdmin = folder == "admin" ? true : false;
        collection.set(command.data.name, command);
      }
    }
  }
}
