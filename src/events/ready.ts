import { ActivityType, Client } from "discord.js";
import { colorANSI, loggerBot } from "../utils/Utils";
import { config } from "../config";
import Reminder from "../database/models/Reminder";

export default (client: Client): void => {
  client.on("ready", async () => {
    if (client.user) {
      loggerBot(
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

    loggerBot(
      `Set presence to: ${client.user?.presence.activities[0].name}`,
      false,
      colorANSI.FG_BRIGHT_MAGENTA
    );

    // load reminders and timeouts
    const reminders = await Reminder.find({});

    if (reminders.length <= 0) return;

    for (const reminder of reminders) {
      const timeRemaining = parseInt(reminder.date) - Date.now();
      setTimeout(
        async () => {
          const user = await client.users.fetch(reminder.user);
          loggerBot(`Sending reminder to ${user.username}`);
          user.send({
            embeds: [
              {
                thumbnail: {
                  url: "https://cdn-icons-png.flaticon.com/512/1792/1792931.png",
                },
                title: "🔔 Reminder Notification 🔔",
                description: `# 🎉 Task: **${reminder.task}** 🚀\n\n### 🗓️ Don't forget to complete your task on time! 🕒\n\n***🌟 Keep up the great work! 🌟***`,
                footer: {
                  text: client.user?.username || "",
                  icon_url: client.user?.displayAvatarURL(),
                },
                timestamp: new Date().toISOString(),
                color: 0xffff00,
              },
            ],
          });
          await Reminder.deleteOne({ _id: reminder._id });
        },
        timeRemaining <= 0 ? 500 : timeRemaining
      );
    }
    loggerBot(
      `Loaded ${reminders.length} reminders`,
      false,
      colorANSI.FG_BRIGHT_MAGENTA
    );
  });
};
