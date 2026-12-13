import { config } from "../../../config";
import type { MessageCommand } from "../../../utils/types";
import { replyEmbed, resolveGuildMember } from "../../../utils/Utils";

const command: MessageCommand = {
  name: "p",
  description:
    "Add role buyer to the tagged user and ask them to give +rep to the owner",
  usage: "p <user>",
  execute: async (message, args) => {
    const user = await resolveGuildMember(message, args[0]);
    if (!user) {
      return replyEmbed(message, {
        title: "Please tag the user or provide their ID",
        description: `Usage: ${config.prefix}p <user>`,
        type: "error",
      });
    }

    await user.roles.add([config.stats.roles.buyer, config.stats.roles.norep]);

    await message.channel.send(
      `### (ﾉ´ヮ´)ﾉ*:･ﾟ✧ **HEY ${user}!**<a:hewo:1345350098409885727>
> <a:giveaway_horn:1345335774681497652> Thanks a bunch for grabbing the script! You're ***Awesome***! <a:giveaway_horn:1345335774681497652>
> Spread the love! <:love:1345382189553942589> Give our amazing owner, **<@${config.owner}>** <a:crown:1345335754137538623> , a ***+rep*** in <#${config.stats.repChannelId}>!
> <a:alert:1345335745463717920> **It's super easy!** <a:alert:1345335745463717920>
> <a:arrow_kanan:1345335733702889502> Like this :
\`\`\`
+rep @erzysh Rotasi V3
\`\`\`
> <a:arrow_kanan:1345335733702889502> Or, get creative! (¬‿¬)
\`\`\`
+rep @erzysh 💯 S̶c̶r̶i̶p̶t̶ ̶i̶s̶ ̶F̶I̶R̶E̶!̶  🔥🔥
\`\`\`
> ### <a:pin:1345372882368200725> We can't wait to see your rep! (づ｡◕‿‿◕｡)づ <a:pin:1345372882368200725>`,
    );
  },
};

export default command;
