import {
  ActionRowBuilder,
  APIEmbed,
  ButtonBuilder,
  ButtonStyle,
  Colors,
} from "discord.js";
import { config } from "../../../config";
import UserTimer from "../../../database/models/UserTimerData";
import { MessageCommand, TimerData, UserTimerData } from "../../../utils/types";
import { animatedEmojiToUrl, replyEmbed } from "../../../utils/Utils";
// aku akan menggunakan ini sebagai pengatur timer metode belajae, teknik pomodoro, dan teknik ultradian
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

export = {
  name: "timer",
  description: "running time management",
  usage: "timer <method>",
  execute: async (message, args, client) => {
    if (args.length === 0) {
      const userTimer = client.timer.get(message.author.id);

      if (!userTimer)
        return replyEmbed(message, {
          title: "No timer found",
          description: `You don't have any timer set. \nHere are some methods you can try:\n- \`${
            config.prefix
          }timer ${Object.keys(timerMethods).join(
            `\`\n- \`${config.prefix}timer `
          )}\``,
          type: "error",
          footer: "user",
        });

      const reply = await message.reply({
        embeds: [
          (await replyEmbed(message, {
            title: "Your current timer",
            fields: [
              {
                name: "Method",
                value: userTimer.name,
                inline: true,
              },
              {
                name: "Current Cycle",
                value: `Time to ${
                  userTimer.name === "pomodoro"
                    ? userTimer.cycle[userTimer.currentCycle] === 25
                      ? "WORK"
                      : "REST"
                    : userTimer.cycle[userTimer.currentCycle] === 90
                    ? "WORK"
                    : "REST"
                } [${userTimer.currentCycle}/${userTimer.cycle.length}]`,
                inline: true,
              },
              {
                name: "Time Remaining",
                value: `${
                  userTimer.cycle[userTimer.currentCycle]
                } minutes <t:${Math.floor(
                  userTimer.seconds[userTimer.currentCycle] / 1000
                )}:R>`,
                inline: true,
              },
            ],
            color: Colors.Yellow,
            onlyEmbed: true,
            thumbnail: { url: animatedEmojiToUrl(config.media.emojis.bell) },
            footer: "user",
          })) as APIEmbed,
        ],
        components: [
          new ActionRowBuilder<ButtonBuilder>().addComponents(
            new ButtonBuilder()
              .setCustomId("stop_timer")
              .setLabel("Stop Timer")
              .setStyle(ButtonStyle.Danger)
              .setEmoji(config.media.emojis.no)
          ),
        ],
      });

      reply
        .awaitMessageComponent({
          filter: (i) => i.user.id === message.author.id,
          time: 60000,
        })
        .then((i) => {
          if (i.customId === "stop_timer") {
            client.timer.delete(message.author.id);
            UserTimer.deleteOne({
              user: message.author.id,
            });
            reply.edit({
              embeds: [
                replyEmbed(message, {
                  title: "Timer Stopped",
                  description: "Timer has been stopped by user.",
                  type: "success",
                  footer: "user",
                  onlyEmbed: true,
                }) as APIEmbed,
              ],
            });
          }
        })
        .catch(() =>
          reply.edit({
            components: [],
          })
        );
      return;
    }

    const method = timerMethods[args[0]];
    if (!method)
      return replyEmbed(message, {
        title: "Invalid method",
        description: `Please provide a valid method. \nHere are some methods you can try:\n- \`${
          config.prefix
        }timer ${Object.keys(timerMethods).join(
          `\`\n- \`${config.prefix}timer `
        )}\``,
        type: "error",
        footer: "user",
      });

    function calctotalminutes(current: number, cycle: number[]) {
      let total = 0;
      for (let i = 0; i < current; i++) {
        total += cycle[i];
      }
      return total;
    }

    const userTimer: UserTimerData = {
      name: method.name,
      currentCycle: 0,
      seconds: method.cycle.reduce((acc, s) => {
        const lastTimestamp = acc.length > 0 ? acc[acc.length - 1] : Date.now();
        acc.push(lastTimestamp + s * 60_000);
        return acc;
      }, [] as number[]),
      cycle: method.cycle,
      user: message.author.id,
    };

    //set timer and send dm message to author if the interval reached
    client.timer.set(message.author.id, userTimer);
    await UserTimer.create(userTimer);

    userTimer.seconds.forEach((s, i) => {
      setTimeout(() => {
        if (i === userTimer.cycle.length - 1) {
          UserTimer.deleteOne({
            user: message.author.id,
          });
        }
        client.timer.set(message.author.id, {
          ...userTimer,
          currentCycle: i,
        });
        UserTimer.findOneAndUpdate(
          { user: message.author.id },
          { currentCycle: i }
        );
        message.author.send({
          embeds: [
            {
              title: `${
                userTimer.name === "pomodoro"
                  ? userTimer.cycle[i] === 25
                    ? "Work"
                    : "Rest"
                  : userTimer.cycle[i] === 90
                  ? "Work"
                  : "Rest"
              }`,
              description: `${
                userTimer.name === "pomodoro"
                  ? userTimer.cycle[i] === 25
                    ? "Time to work"
                    : "Time to rest"
                  : userTimer.cycle[i] === 90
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
      }, s - Date.now());
    });

    return replyEmbed(message, {
      title: "Timer set",
      description: `Timer set to ${method.name}.`,
      type: "success",
      footer: "user",
    });
  },
} as MessageCommand;
