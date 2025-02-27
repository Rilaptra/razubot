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
    rdp: "CPU: %d% | RAM: %d / 13.9 GB",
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
    rdp: getRDPInfo(),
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
  getChannel(guild, channelId.rdp)?.setName(
    template.rdp
      .replace("%d", data.rdp.cpu.toFixed(0).toString())
      .replace("%d", (data.rdp.ram / 1024).toFixed(2).toString())
  );
  getChannel(guild, channelId.date)?.setName(data.date);
}

function getChannel(guild: Guild, channelId: string) {
  return guild.channels.cache.get(channelId);
}

function getRDPInfo(): { cpu: number; ram: number } {
  // get cpu usage in percentage and ram usage in MB
  // using powershell

  try {
    // Import the child_process module to execute PowerShell commands
    const { execSync } = require("child_process");

    // PowerShell command to get CPU usage percentage
    const cpuCommand = `powershell "Get-Counter '\\Processor(_Total)\\% Processor Time' | Select-Object -ExpandProperty CounterSamples | Select-Object -ExpandProperty CookedValue"`;
    const cpuUsage = parseFloat(execSync(cpuCommand).toString().trim());

    // PowerShell command to get RAM usage in MB
    const ramCommand = `powershell "(Get-Counter '\\Memory\\Committed Bytes').CounterSamples.CookedValue / 1MB"`;
    const ramUsage = parseFloat(execSync(ramCommand).toString().trim());

    return {
      cpu: cpuUsage,
      ram: ramUsage,
    };
  } catch (error) {
    console.error("Error retrieving system information:", error);
    // Return default values in case of error
    return {
      cpu: -1,
      ram: -1,
    };
  }
}
