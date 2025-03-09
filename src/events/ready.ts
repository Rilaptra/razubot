import { Activity, ActivityType, PresenceManager } from "discord.js";
import { colorANSI, loggerBot } from "../utils/Utils";
import { config } from "../config";
import { loadReminders } from "../functions/loadReminders";
import { CustomClient } from "../utils/types";
import { serverStatistic } from "../functions/serverStatistic";
import { loadTimers } from "../functions/loadTimer";

export default (client: CustomClient): void => {
  client.on("ready", async () => {
    if (!client.user) return loggerBot("User not found", true);
    loggerBot(
      `Logged in as ${client.user.tag}!`,
      false,
      colorANSI.FG_BRIGHT_CYAN
    );

    // const rpAssets: RawRichPresenceAssets = {};
    // const rp = new RichPresenceAssets(rpActivity, rpAssets);

    client.user.setPresence({
      status: "online",
      activities: [
        {
          name: `command ${config.prefix}help for help`,
          type: ActivityType.Playing,
          state: "EshMarket Bot",
        },
      ],
    });

    loggerBot(
      `Set presence to: ${client.user?.presence.activities[0].name}`,
      false,
      colorANSI.FG_BRIGHT_MAGENTA
    );

    // load reminders and timeouts
    await loadReminders(client);

    // load timer
    await loadTimers(client);

    // load server statistic
    const serverFunc = async () => {
      try {
        const guild = await client.guilds.fetch(process.env.GUILD_ID!);
        await guild.members.fetch();
        serverStatistic(guild);
      } catch (error) {
        loggerBot(`Error loading server statistic: ${error}`, true);
      }
    };
    await serverFunc();
    setInterval(serverFunc, 1000 * 60 * 5);
    loggerBot("Server statistic loaded", false, colorANSI.FG_BRIGHT_MAGENTA);
  });
};
