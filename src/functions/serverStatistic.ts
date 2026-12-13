import type { Guild } from "discord.js";
import { cpus, freemem, totalmem, uptime } from "node:os";
import { config } from "../config";
import { loggerBot } from "../utils/Utils";

interface CpuSnapshot {
  idle: number;
  total: number;
}

const lastChannelNames = new Map<string, string>();
let prevCpu: CpuSnapshot = readCpuSnapshot();

function readCpuSnapshot(): CpuSnapshot {
  let idle = 0;
  let total = 0;
  for (const cpu of cpus()) {
    idle += cpu.times.idle;
    total +=
      cpu.times.user +
      cpu.times.nice +
      cpu.times.sys +
      cpu.times.idle +
      cpu.times.irq;
  }
  return { idle, total };
}

function getSystemMetrics() {
  const current = readCpuSnapshot();
  const totalDelta = current.total - prevCpu.total;
  const idleDelta = current.idle - prevCpu.idle;
  prevCpu = current;

  const cpuPercent =
    totalDelta > 0
      ? Math.max(0, Math.min(100, (1 - idleDelta / totalDelta) * 100))
      : 0;

  const totalGb = totalmem() / 1024 ** 3;
  const usedGb = (totalmem() - freemem()) / 1024 ** 3;

  const upSecs = Math.floor(uptime());
  const days = Math.floor(upSecs / 86_400);
  const hours = Math.floor((upSecs % 86_400) / 3_600);
  const minutes = Math.floor((upSecs % 3_600) / 60);

  return {
    cpuPercent,
    usedGb,
    totalGb,
    uptime: { days, hours, minutes },
  };
}

async function renameIfChanged(
  guild: Guild,
  channelId: string,
  nextName: string,
): Promise<void> {
  if (lastChannelNames.get(channelId) === nextName) return;
  const channel = guild.channels.cache.get(channelId);
  if (!channel || !("setName" in channel)) return;

  try {
    await channel.setName(nextName);
    lastChannelNames.set(channelId, nextName);
  } catch (error) {
    loggerBot(`Failed updating stat channel ${channelId}: ${error}`, true);
  }
}

export async function serverStatistic(guild: Guild): Promise<void> {
  const { channels, roles } = config.stats;
  const sys = getSystemMetrics();

  let buyers = 0;
  let visitors = 0;
  let bots = 0;
  for (const member of guild.members.cache.values()) {
    if (member.roles.cache.has(roles.buyer)) buyers++;
    if (member.roles.cache.has(roles.visitor)) visitors++;
    if (member.user.bot) bots++;
  }

  const now = new Date();
  const dateLabel = `⟨ ${now.toLocaleTimeString("en-US", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
  })} ⟩ • [ ${now.toLocaleDateString("en-GB")} ]`;

  await Promise.all([
    renameIfChanged(guild, channels.buyer, `✨ • ⟩ Buyer: ${buyers}`),
    renameIfChanged(guild, channels.visitor, `👀 • ⟩ Visitor: ${visitors}`),
    renameIfChanged(
      guild,
      channels.member,
      `👤 • ⟩ Member: ${guild.memberCount}`,
    ),
    renameIfChanged(guild, channels.bot, `🤖 • ⟩ Bot: ${bots}`),
    renameIfChanged(
      guild,
      channels.rdp,
      `CPU: ${sys.cpuPercent.toFixed(0)}% | RAM: ${sys.usedGb.toFixed(2)}/${sys.totalGb.toFixed(1)}GB`,
    ),
    renameIfChanged(guild, channels.date, dateLabel),
    renameIfChanged(
      guild,
      channels.uptime,
      `⏱ • ⟩ Uptime: ${sys.uptime.days}:${sys.uptime.hours}:${sys.uptime.minutes}`,
    ),
  ]);
}
