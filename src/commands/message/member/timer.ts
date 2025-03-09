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
import {
  sendUserTimerMessage,
  setIntervalTimer,
} from "../../../functions/loadTimer";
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
                  userTimer.currentCycle % 2 == 0 ? "WORK" : "REST"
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
        .then(async (i) => {
          if (i.customId === "stop_timer") {
            client.timer.delete(message.author.id);
            UserTimer.deleteOne({
              user: message.author.id,
            });
            reply.edit({
              embeds: [
                (await replyEmbed(message, {
                  title: "Timer Stopped",
                  description: "Timer has been stopped by user.",
                  type: "success",
                  footer: "user",
                  onlyEmbed: true,
                })) as APIEmbed,
              ],
              components: [],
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
    if (client.timer.get(message.author.id)) {
      return replyEmbed(message, {
        title: "Timer already set",
        description: "You already have a timer set. Please stop it first.",
        type: "error",
        footer: "user",
      });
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
    const usertimerdata =
      (await UserTimer.findOne({ user: message.author.id })) ||
      (await UserTimer.create(userTimer));
    setIntervalTimer(usertimerdata, client);

    return replyEmbed(message, {
      title: "Timer set",
      description: `Timer set to ${method.name}.`,
      type: "success",
      footer: "user",
    });
  },
} as MessageCommand;
