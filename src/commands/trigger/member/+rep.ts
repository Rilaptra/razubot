import { config } from "../../../config";
import { TriggerCommand } from "../../../utils/types";
import { replyEmbed } from "../../../utils/Utils";

export = {
  name: "+rep",
  execute: async (message, args, client) => {
    const me =
      message.mentions.users.first() || args[0]?.includes(`<@${config.owner}>`);

    if (!me)
      return replyEmbed(message, {
        title: "Please tag the owner or provide their ID",
        description: "Usage: +rep <user>",
        type: "error",
      });

    replyEmbed(message, {
      title: `Thanks ${message.author.username} for buying my script!`,
      footer: {
        text: client.user?.username || "",
        icon_url: client.user?.displayAvatarURL(),
      },
      color: 0x00ff00,
    });
  },
} as TriggerCommand;
