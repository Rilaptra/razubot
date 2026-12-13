import { config } from "../../../config";
import type { TriggerCommand } from "../../../utils/types";
import { replyEmbed } from "../../../utils/Utils";

const trigger: TriggerCommand = {
  name: "+rep",
  execute: async (message, args, client) => {
    const mentionsOwner =
      message.mentions.users.has(config.owner) ||
      args.some((arg) => arg.includes(config.owner));

    if (!mentionsOwner) {
      return replyEmbed(message, {
        title: "Please tag the owner",
        description: `Usage: \`+rep <@${config.owner}> <review>\``,
        type: "error",
      });
    }

    await replyEmbed(message, {
      title: `Thanks ${message.author.username} for buying my script!`,
      footer: {
        text: client.user?.username || "",
        icon_url: client.user?.displayAvatarURL(),
      },
      color: 0x00ff00,
    });
  },
};

export default trigger;
