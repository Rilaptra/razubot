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
    uptime: "1345284581481381918",
  };

  const template = {
    buyer: "✨ • ⟩ Buyer: %d",
    visitor: "👀 • ⟩ Visitor: %d",
    member: "👤 • ⟩ Member: %d",
    bot: "🤖 • ⟩ Bot: %d",
    rdp: "CPU: %d% | RAM: %d / 13.9 GB",
    uptime: "⏱ • ⟩ Uptime: %d:%d:%d",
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
  getChannel(guild, channelId.uptime)?.setName(
    template.uptime
      .replace("%d", data.rdp.uptime.days.toString())
      .replace("%d", data.rdp.uptime.hours.toString())
      .replace("%d", data.rdp.uptime.minutes.toString())
  );

  console.log(data);
}

function getChannel(guild: Guild, channelId: string) {
  return guild.channels.cache.get(channelId);
}

/**
 * Gets information about the current RDP session including CPU usage, RAM usage, and system uptime.
 *
 * @returns {Object} An object containing system resource information
 * @returns {number} .cpu - CPU usage as percentage
 * @returns {number} .ram - Physical RAM in use in MB
 * @returns {Object} .uptime - System uptime information
 * @returns {number} .uptime.days - Days system has been running
 * @returns {number} .uptime.hours - Hours system has been running (excluding days)
 * @returns {number} .uptime.minutes - Minutes system has been running (excluding hours and days)
 * @returns {number} .uptime.totalHours - Total hours system has been running
 */
function getRDPInfo() {
  try {
    // Import the child_process module to execute PowerShell commands
    const { execSync } = require("child_process");

    // PowerShell command to get CPU usage percentage
    const cpuCommand = `powershell "Get-Counter '\\Processor(_Total)\\% Processor Time' | Select-Object -ExpandProperty CounterSamples | Select-Object -ExpandProperty CookedValue"`;
    const cpuUsage = parseFloat(execSync(cpuCommand).toString().trim());

    // PowerShell command to get RAM usage in MB
    const ramCommand = `powershell "(Get-Counter '\\Memory\\Committed Bytes').CounterSamples.CookedValue / 1MB"`;
    const ramUsage = parseFloat(execSync(ramCommand).toString().trim());

    // Simplified uptime commands - execute each separately
    const bootTimeCommand = `powershell "[Management.ManagementDateTimeConverter]::ToDateTime((Get-WmiObject Win32_OperatingSystem).LastBootUpTime)"`;
    const bootTimeStr = execSync(bootTimeCommand).toString().trim();
    const bootTime = new Date(bootTimeStr);
    const currentTime = new Date();

    // Calculate time difference in milliseconds
    const diffMs = currentTime.getTime() - bootTime.getTime();

    // Convert to days, hours, minutes
    const days = Math.floor(diffMs / (24 * 60 * 60 * 1000));
    const hours = Math.floor(
      (diffMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000)
    );
    const minutes = Math.floor((diffMs % (60 * 60 * 1000)) / (60 * 1000));
    const totalHours = Math.round((diffMs / (60 * 60 * 1000)) * 100) / 100; // Round to 2 decimal places

    const uptime = {
      days: days,
      hours: hours,
      minutes: minutes,
      totalHours: totalHours,
    };

    return {
      cpu: cpuUsage,
      ram: ramUsage,
      uptime: uptime,
    };
  } catch (error) {
    console.error("Error retrieving system information:", error);
    // Return default values in case of error
    return {
      cpu: -1,
      ram: -1,
      uptime: {
        days: -1,
        hours: -1,
        minutes: -1,
        totalHours: -1,
      },
    };
  }
}
