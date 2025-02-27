import Reminder from "../database/models/Reminder";
import { CustomClient } from "../utils/types";
import { colorANSI, loggerBot } from "../utils/Utils";

export async function loadReminders(client: CustomClient) {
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
}
