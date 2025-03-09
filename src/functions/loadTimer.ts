import { Colors } from "discord.js";
import UserTimer from "../database/models/UserTimerData";
import { CustomClient } from "../utils/types";
import { animatedEmojiToUrl, colorANSI, loggerBot } from "../utils/Utils";
import { config } from "../config";

export async function loadTimers(client: CustomClient) {
  try {
    const timers = await UserTimer.find({});

    if (timers.length <= 0) {
      loggerBot(`No timers to load.`, false, colorANSI.FG_BRIGHT_MAGENTA);
      return;
    }

    loggerBot(
      `Loading ${timers.length} timers...`,
      false,
      colorANSI.FG_BRIGHT_MAGENTA
    );

    for (const timer of timers) {
      if (
        !timer.seconds ||
        !Array.isArray(timer.seconds) ||
        timer.seconds.length === 0
      ) {
        loggerBot(
          `Timer for user ${timer.user} has invalid or empty seconds array, skipping.`,
          true,
          colorANSI.FG_RED
        );
        continue;
      }
      if (timer.currentCycle >= timer.seconds.length) {
        loggerBot(
          `Timer for user ${timer.user} has invalid currentCycle, skipping.`,
          true,
          colorANSI.FG_RED
        );
        continue;
      }

      for (let i = timer.currentCycle; i < timer.seconds.length; i++) {
        const cycleSeconds = timer.seconds[i];
        if (typeof cycleSeconds !== "number") {
          loggerBot(
            `Invalid cycle seconds value for timer of user ${timer.user} at index ${i}, skipping this cycle.`,
            true,
            colorANSI.FG_RED
          );
          continue;
        }

        let timeRemaining = cycleSeconds - Date.now();

        if (timeRemaining <= 0) {
          timeRemaining = 1000; // Minimum 1 second delay for overdue timers to avoid immediate execution and potential blocking.
        }

        setTimeout(async () => {
          try {
            const currentCycleIndex = i;
            const isLastCycle = currentCycleIndex === timer.seconds.length - 1;

            if (isLastCycle) {
              await UserTimer.deleteOne({ user: timer.user });
              client.timer.delete(timer.user);
              loggerBot(
                `Timer deleted for user ${timer.user} - ${timer.name} (Last Cycle)`,
                false,
                colorANSI.FG_BRIGHT_MAGENTA
              );
            } else {
              await UserTimer.findByIdAndUpdate(timer._id, {
                currentCycle: currentCycleIndex + 1,
              });
              client.timer.set(timer.user, {
                ...timer.toObject(),
                currentCycle: currentCycleIndex + 1,
              });
            }

            const user = await client.users.fetch(timer.user);
            if (!user) {
              loggerBot(
                `Could not fetch user ${timer.user} for timer notification.`,
                true,
                colorANSI.FG_RED
              );
              return;
            }

            await user.send({
              embeds: [
                {
                  title: `${
                    timer.name === "pomodoro"
                      ? timer.cycle[currentCycleIndex] === 25
                        ? "Work"
                        : "Rest"
                      : timer.cycle[currentCycleIndex] === 90
                      ? "Work"
                      : "Rest"
                  }`,
                  description: `${
                    timer.name === "pomodoro"
                      ? timer.cycle[currentCycleIndex] === 25
                        ? "Time to work"
                        : "Time to rest"
                      : timer.cycle[currentCycleIndex] === 90
                      ? "Time to work"
                      : "Time to rest"
                  }`,
                  color: Colors.Yellow,
                  thumbnail: {
                    url: animatedEmojiToUrl(config.media.emojis.bell),
                  },
                },
              ],
            });
            loggerBot(
              `Timer cycle ${currentCycleIndex + 1} for ${user.username} - ${
                timer.name
              } `,
              false,
              colorANSI.FG_BRIGHT_MAGENTA
            );
          } catch (error) {
            loggerBot(
              `Error processing timer cycle for user ${timer.user}: ${error}`,
              true,
              colorANSI.FG_RED
            );
          }
        }, timeRemaining);
      }

      client.timer.set(timer.user, timer);
    }

    loggerBot(
      `Loaded ${timers.length} timers successfully.`,
      false,
      colorANSI.FG_BRIGHT_MAGENTA
    );
  } catch (error) {
    loggerBot(`Error loading timers: ${error}`, true, colorANSI.FG_RED);
  }
}
