import { config } from "../../../config";
import { Utils } from "../../../utils/Utils";
import { TriggerCommand } from "../../../utils/types";

export = {
  name: "+rep",
  execute: async (message, args, client) => {
    const me =
      message.mentions.users.first() || args[0]?.includes(`<@${config.owner}>`);

    if (!me)
      return message.reply({
        embeds: [
          Utils.createErrorEmbed({
            message: "Please tag the owner or provide their ID",
            code: "INVALID_ARGUMENT",
            status: 400,
          }),
        ],
      });

    await message.reply({
      embeds: [
        {
          title: `Thanks ${message.author.username} for buying my script!`,
          footer: {
            text: client.user?.username || "",
            icon_url: client.user?.displayAvatarURL(),
          },
          timestamp: new Date().toISOString(),
          color: 0x00ff00,
        },
      ],
    });
  },
} as TriggerCommand;
