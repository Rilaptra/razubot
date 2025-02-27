import * as path from "path";
import * as fs from "fs";
import { CustomClient } from "../utils/types";

export function loadEvents(client: CustomClient) {
  const eventsPath = path.join(__dirname, "../events");
  const eventFiles = fs
    .readdirSync(eventsPath)
    .filter((file) => file.endsWith(".ts"));

  for (const file of eventFiles) {
    const event = require(`../events/${file}`).default;
    event(client);
  }
}
