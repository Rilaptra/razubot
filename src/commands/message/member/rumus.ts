import axios from "axios";
import { replyEmbed } from "../../../utils/Utils";
import { MessageCommand } from "../../../utils/types";

export = {
  name: "rumus",
  description: "nulis rumus return gambar",
  usage: "rumus <rumus>",
  execute: async (message, args, client) => {
    if (args.length === 0)
      return replyEmbed(message, {
        title: "Rumus tidak boleh kosong",
        type: "error",
      });

    try {
      const content = args.join(" ");
      const url = `http://latex.codecogs.com/png.image?\\dpi{200}\\bg{white}&space;${content
        .trim()
        .replaceAll(" ", "&space;")}`;

      message.channel.send(url);
    } catch (error) {
      replyEmbed(message, {
        title: "Error",
        description: (error as { message: string }).message,
        type: "error",
      });
    }
  },
} as MessageCommand;
