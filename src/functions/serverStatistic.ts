import { Guild } from "discord.js";
import { colorANSI, loggerBot } from "../utils/Utils";

export function serverStatistic(guild: Guild) {
  const channelId = {
    buyer: "1218912064320573481",
    visitor: "1127785546027122760",
    member: "1127781550143053884",
    bot: "1127782018021867591",
    rdp: "1128511482720702504",
    date: "1315590533426712596",
  };

  const template = {
    buyer: "✨ • ⟩ Buyer: %d",
    visitor: "👀 • ⟩ Visitor: %d",
    member: "👤 • ⟩ Member: %d",
    bot: "🤖 • ⟩ Bot: %d",
    rdp: "CPU: %d% | RAM: %d MB",
  };

  const role = {
    buyer: "1202523972957380618",
    visitor: "1110518344085426248",
  };

  const data = {
    buyer: guild.members.cache.filter((m) => m.roles.cache.has(role.buyer))
      .size,
    visitor: guild.members.cache.filter((m) => m.roles.cache.has(role.visitor))
      .size,
    member: guild.memberCount,
    bot: guild.members.cache.filter((m) => m.user.bot).size,
    date: `⟨ ${new Date().toLocaleTimeString("en-US", {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
    })} ⟩ • [ ${new Date().toLocaleDateString("en-GB")} ]`,
  };

  getChannel(guild, channelId.buyer)?.setName(
    template.buyer.replace("%d", data.buyer.toString())
  );
  getChannel(guild, channelId.visitor)?.setName(
    template.visitor.replace("%d", data.visitor.toString())
  );
  getChannel(guild, channelId.member)?.setName(
    template.member.replace("%d", data.member.toString())
  );
  getChannel(guild, channelId.bot)?.setName(
    template.bot.replace("%d", data.bot.toString())
  );
  // getChannel(guild, channelId.rdp)?.setName(

  // )
  getChannel(guild, channelId.date)?.setName(data.date);
  loggerBot(
    `Updated server statistic: ${JSON.stringify(data, null, 2)}`,
    false,
    colorANSI.FG_BRIGHT_CYAN
  );
}

function getChannel(guild: Guild, channelId: string) {
  return guild.channels.cache.get(channelId);
}

function getRDPInfo() {
  // get cpu usage int percentage and ram usage in MB
}
