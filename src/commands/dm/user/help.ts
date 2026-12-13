import type { Message } from "discord.js";
import type { DMCommand } from "../../../utils/types";
import helpCommand from "../../message/member/help";

const command: DMCommand = {
  name: "help",
  description: "Shows all available commands",
  usage: "help [command] (optional)",
  execute: async (message, args, client) => {
    await helpCommand.execute(
      message as unknown as Message<true>,
      args,
      client,
    );
  },
};

export default command;
