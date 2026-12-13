import { Colors } from "discord.js";
import { config } from "../config";
import { ReminderRepo, TimerRepo } from "../database/db";
import type { CustomClient } from "../utils/types";
import { animatedEmojiToUrl, loggerBot } from "../utils/Utils";

const MAX_TIMEOUT_MS = 2_147_483_647;

export class DaemonScheduler {
  private readonly client: CustomClient;
  private handle: ReturnType<typeof setTimeout> | null = null;
  private running = false;
  private processing = false;

  constructor(client: CustomClient) {
    this.client = client;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    loggerBot("Daemon scheduler started.");
    void this.tick();
  }

  stop(): void {
    this.running = false;
    if (this.handle) {
      clearTimeout(this.handle);
      this.handle = null;
    }
  }

  reschedule(): void {
    if (!this.running) return;
    if (this.handle) {
      clearTimeout(this.handle);
      this.handle = null;
    }

    const nextReminder = ReminderRepo.getNextDueAt();
    const nextTimer = TimerRepo.getNextDueAt();
    const candidates = [nextReminder, nextTimer].filter(
      (v): v is number => v !== null,
    );

    if (candidates.length === 0) return;

    const earliest = Math.min(...candidates);
    const delay = Math.min(Math.max(earliest - Date.now(), 50), MAX_TIMEOUT_MS);

    this.handle = setTimeout(() => {
      this.handle = null;
      void this.tick();
    }, delay);
  }

  private async tick(): Promise<void> {
    if (!this.running || this.processing) return;
    this.processing = true;

    try {
      const now = Date.now();
      await this.processDueReminders(now);
      await this.processDueTimers(now);
    } catch (error) {
      loggerBot(`Scheduler tick error: ${error}`, true);
    } finally {
      this.processing = false;
      this.reschedule();
    }
  }

  private async processDueReminders(now: number): Promise<void> {
    const dueReminders = ReminderRepo.findDue(now);
    for (const reminder of dueReminders) {
      // Remove first so transient DM failures cannot create infinite retry loops
      ReminderRepo.deleteById(reminder.id);
      try {
        const user = await this.client.users.fetch(reminder.user_id);
        await user.send({
          embeds: [
            {
              thumbnail: {
                url: animatedEmojiToUrl(config.media.emojis.announcement),
              },
              title: `${config.media.emojis.bell} Reminder Notification! ${config.media.emojis.bell}`,
              description: `- Task:\n\`\`\`\n${reminder.task}\n\`\`\`\n- Task was scheduled for <t:${Math.floor(reminder.due_at / 1000)}:R>!`,
              footer: {
                text: this.client.user?.username || "RazuBot",
                icon_url: this.client.user?.displayAvatarURL(),
              },
              timestamp: new Date().toISOString(),
              color: Colors.Yellow,
            },
          ],
        });
        loggerBot(`Sent reminder #${reminder.id} to ${user.username}`);
      } catch (error) {
        loggerBot(
          `Failed sending reminder #${reminder.id} to ${reminder.user_id}: ${error}`,
          true,
        );
      }
    }
  }

  private async processDueTimers(now: number): Promise<void> {
    const dueTimers = TimerRepo.findDue(now);
    for (const timer of dueTimers) {
      let cycleIndex = timer.currentCycle;
      while (
        cycleIndex + 1 < timer.seconds.length &&
        (timer.seconds[cycleIndex + 1] ?? Infinity) <= now
      ) {
        cycleIndex++;
      }

      const nextCycle = cycleIndex + 1;
      const isFinished = nextCycle >= timer.seconds.length;

      if (isFinished) {
        TimerRepo.deleteByUser(timer.user);
      } else {
        TimerRepo.advanceCycle(
          timer.user,
          nextCycle,
          timer.seconds[nextCycle] ?? now + 60_000,
        );
      }

      try {
        const user = await this.client.users.fetch(timer.user);
        const isRestNext = cycleIndex % 2 === 0;
        const title = isFinished
          ? "Timer Complete!"
          : isRestNext
            ? "Rest"
            : "Work";
        const description = isFinished
          ? `Your **${timer.name}** session has finished. Great job!`
          : isRestNext
            ? `Time to rest (${timer.cycle[nextCycle] ?? 0} min) — cycle ${nextCycle + 1}/${timer.cycle.length}`
            : `Time to work (${timer.cycle[nextCycle] ?? 0} min) — cycle ${nextCycle + 1}/${timer.cycle.length}`;

        await user.send({
          embeds: [
            {
              title,
              description,
              color: isFinished ? Colors.Green : Colors.Yellow,
              thumbnail: {
                url: animatedEmojiToUrl(config.media.emojis.bell),
              },
              timestamp: new Date().toISOString(),
            },
          ],
        });
        loggerBot(
          `Timer cycle ${cycleIndex + 1}/${timer.cycle.length} (${timer.name}) -> ${user.username}`,
        );
      } catch (error) {
        loggerBot(
          `Failed sending timer notification to ${timer.user}: ${error}`,
          true,
        );
      }
    }
  }
}
