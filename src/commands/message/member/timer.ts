import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  Colors,
} from "discord.js";
import { config } from "../../../config";
import { TimerRepo } from "../../../database/db";
import type {
  MessageCommand,
  TimerData,
  UserTimerData,
} from "../../../utils/types";
import {
  animatedEmojiToUrl,
  buildEmbed,
  replyEmbed,
} from "../../../utils/Utils";

const timerMethods: Record<string, TimerData> = {
  pomodoro: {
    name: "pomodoro",
    cycle: [25, 5, 25, 5, 25, 5, 25, 30],
  },
  ultradian: {
    name: "ultradian",
    cycle: [90, 20],
  },
};

const command: MessageCommand = {
  name: "timer",
  description: "Running time management (Pomodoro / Ultradian)",
  usage: "timer [method]",
  execute: async (message, args, client) => {
    const existing = TimerRepo.findByUser(message.author.id);

    if (args.length === 0) {
      if (!existing) {
        return replyEmbed(message, {
          title: "No timer found",
          description: `You don't have any active timer.\nAvailable methods:\n- \`${config.prefix}timer ${Object.keys(timerMethods).join(`\`\n- \`${config.prefix}timer `)}\``,
          type: "error",
          footer: "user",
        });
      }

      const reply = await message.reply({
        embeds: [
          buildEmbed(message, {
            title: "Your current timer",
            fields: [
              { name: "Method", value: existing.name, inline: true },
              {
                name: "Current Cycle",
                value: `Time to ${existing.currentCycle % 2 === 0 ? "WORK" : "REST"} [${existing.currentCycle + 1}/${existing.cycle.length}]`,
                inline: true,
              },
              {
                name: "Next Switch",
                value: `${existing.cycle[existing.currentCycle] ?? 0} min (<t:${Math.floor((existing.seconds[existing.currentCycle] ?? Date.now()) / 1000)}:R>)`,
                inline: true,
              },
            ],
            color: Colors.Yellow,
            thumbnail: { url: animatedEmojiToUrl(config.media.emojis.bell) },
            footer: "user",
          }),
        ],
        components: [
          new ActionRowBuilder<ButtonBuilder>().addComponents(
            new ButtonBuilder()
              .setCustomId("stop_timer")
              .setLabel("Stop Timer")
              .setStyle(ButtonStyle.Danger)
              .setEmoji(config.media.emojis.no),
          ),
        ],
      });

      try {
        const i = await reply.awaitMessageComponent({
          filter: (btn) =>
            btn.customId === "stop_timer" && btn.user.id === message.author.id,
          time: 60_000,
        });
        TimerRepo.deleteByUser(message.author.id);
        client.scheduler.reschedule();
        await i.update({
          embeds: [
            buildEmbed(message, {
              title: "Timer Stopped",
              description: "Your timer has been stopped.",
              type: "success",
              footer: "user",
            }),
          ],
          components: [],
        });
      } catch {
        await reply.edit({ components: [] }).catch(() => {});
      }
      return;
    }

    if (existing) {
      return replyEmbed(message, {
        title: "Timer already set",
        description: `You already have an active timer. Run \`${config.prefix}timer\` to stop it first.`,
        type: "error",
        footer: "user",
      });
    }

    const method = timerMethods[args[0].toLowerCase()];
    if (!method) {
      return replyEmbed(message, {
        title: "Invalid method",
        description: `Available methods:\n- \`${config.prefix}timer ${Object.keys(timerMethods).join(`\`\n- \`${config.prefix}timer `)}\``,
        type: "error",
        footer: "user",
      });
    }

    let cursor = Date.now();
    const timestamps = method.cycle.map((minutes) => {
      cursor += minutes * 60_000;
      return cursor;
    });

    const userTimer: UserTimerData = {
      name: method.name,
      currentCycle: 0,
      seconds: timestamps,
      cycle: method.cycle,
      user: message.author.id,
    };

    TimerRepo.upsert(userTimer);
    client.scheduler.reschedule();

    return replyEmbed(message, {
      title: "Timer started",
      description: `Started **${method.name}** session. First switch <t:${Math.floor(timestamps[0] / 1000)}:R>.`,
      type: "success",
      footer: "user",
    });
  },
};

export default command;
