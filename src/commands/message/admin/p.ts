import { GuildTextBasedChannel } from "discord.js";
import { MessageCommand } from "../../../utils/types";
import { replyEmbed } from "../../../utils/Utils";
import { config } from "../../../config";

export = {
  name: "p",
  description:
    "Add role buyer to the tagged user and ask them to give +rep to the owner",
  usage: "p <user>",
  execute: async (message, args, client) => {
    const user =
      message.mentions.users.first() || args[0]?.includes("<@")
        ? (message.channel as GuildTextBasedChannel).guild.members.cache.get(
            args[0]?.match(/<@?(\d+)>/)?.[1] || ""
          )
        : undefined;

    if (!user)
      return replyEmbed(message, {
        title: "Please tag the user or provide their ID",
        description: `Usage: ${config.prefix}p <user>`,
        type: "error",
      });

    const role = {
      buyer: "1202523972957380618",
      norep: "1231936264874496092",
    };
    if (!role) throw new Error("Role not found");

    await user.roles.add(role.buyer);
    await user.roles.add(role.norep);

    await (message.channel as GuildTextBasedChannel).send(
      `${user} Please give rep to <@800976578410053655> in <#1216879089508679790>!
Example: +rep <@800976578410053655> Rotasi V3`
    );
  },
} as MessageCommand;
