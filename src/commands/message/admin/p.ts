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
      `### (ﾉ´ヮ´)ﾉ*:･ﾟ✧ **HEY ${user}!**<a:hewo:1345350098409885727>
> <a:giveaway_horn:1345335774681497652> Thanks a bunch for grabbing the script! You're ***Awesome***! <a:giveaway_horn:1345335774681497652>
> Spread the love! <:love:1345382189553942589> Give our amazing owner, **<@${config.owner}>** <a:crown:1345335754137538623> , a ***+rep*** in <#1216879089508679790>!
> <a:alert:1345335745463717920> **It's super easy!** <a:alert:1345335745463717920>
> <a:arrow_kanan:1345335733702889502> Like this :
\`\`\`
+rep @erzysh Rotasi V3
\`\`\`
> <a:arrow_kanan:1345335733702889502> Or, get creative! (¬‿¬)
\`\`\`
+rep @erzysh :100: S̶c̶r̶i̶p̶t̶ ̶i̶s̶ ̶F̶I̶R̶E̶!̶ :fire~1:
\`\`\`
> ### <a:pin:1345335735598972989> We can't wait to see your rep! (づ｡◕‿‿◕｡)づ <a:pin:1345335735598972989>`
    );
  },
} as MessageCommand;
