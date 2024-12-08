import { ActivityType, Client } from "discord.js";
import { Utils, colorANSI } from "../utils/Utils";
import { config } from "../config";

export default (client: Client): void => {
  client.on("ready", () => {
    if (client.user) {
      Utils.log(
        `Logged in as ${client.user.tag}!`,
        false,
        colorANSI.FG_BRIGHT_CYAN
      );
    }

    client.user?.setPresence({
      status: "online",
      activities: [
        {
          name: `command ${config.prefix}help for help`,
          type: ActivityType.Playing,
        },
      ],
    });

    Utils.log(
      `Set presence to: ${client.user?.presence.activities[0].name}`,
      false,
      colorANSI.FG_BRIGHT_MAGENTA
    );
  });
};
