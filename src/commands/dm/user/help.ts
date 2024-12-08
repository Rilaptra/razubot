import { MessageCommand } from "../../../utils/types";

export = {
  name: "help",
  description: "Shows all available commands",
  usage: "help [command] (optional)",
  execute: async (message, args, client) => {
    require("./../../message/member/help").execute(message, args, client);
  },
} as MessageCommand;
