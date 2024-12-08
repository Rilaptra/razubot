import { ChannelType, GuildTextBasedChannel } from "discord.js";
import { Utils } from "../../../utils/Utils";
import { MessageCommand } from "../../../utils/types";

export = {
  name: "purge",
  description: "Menghapus pesan dalam channel",
  usage: "purge <jumlah>",
  execute: async (message, args, client) => {
    const amount = parseInt(args[0]);
    if (isNaN(amount) || amount <= 0)
      return message.reply({
        embeds: [
          Utils.createErrorEmbed({
            message: "Harap masukkan jumlah pesan yang valid",
            code: "INVALID_ARGUMENT",
            status: 400,
          }),
        ],
      });

    const channel = message.channel as GuildTextBasedChannel;
    if (channel.type !== ChannelType.GuildText)
      return message.reply({
        embeds: [
          Utils.createErrorEmbed({
            message: "Perintah ini hanya dapat digunakan di channel teks",
            code: "INVALID_CHANNEL",
            status: 400,
          }),
        ],
      });

    try {
      await channel.bulkDelete(amount);
      const res = await channel.send(`Berhasil menghapus ${amount} pesan`);
      setTimeout(() => res.delete(), 2 * 1000);
    } catch (error) {
      message.reply({
        embeds: [
          Utils.createErrorEmbed({
            message: "Gagal menghapus pesan",
            code: "ERROR_PURGE",
            status: 500,
          }),
        ],
      });
    }
  },
} as MessageCommand;
