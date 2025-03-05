import { ChannelType, Message } from "discord.js";
import { config } from "../config";
import { colorANSI, loggerBot, parseArgs, replyEmbed } from "../utils/Utils";
import { CustomClient } from "../utils/types";

export default (client: CustomClient): void => {
  client.on("messageCreate", async (message: Message) => {
    console.log(message.content);
    if (message.author.bot) {
      // TODO: webhook detector function
      return;
    }

    if (!message.content.startsWith(config.prefix)) {
      // TODO: custom trigger commands function
      return client.triggers.forEach((command) => {
        if (message.content.toLocaleLowerCase().startsWith(command.name)) {
          command
            .execute(message, message.content.split(" "), client)
            .then(() => loggerBot(`Executed trigger command: ${command.name}`));
          return;
        }
      });
    }

    const args = parseArgs(message.content);
    const commandName = args.shift()?.toLowerCase();
    if (!commandName) return;
    console.log(commandName);
    try {
      if (
        !message.member ||
        !message.guild ||
        message.channel.type === ChannelType.DM
      ) {
        // TODO: handle dm commands
        const dmCommand = client.dmCommands.get(commandName);
        if (!dmCommand) return;
        await dmCommand.execute(message as Message<false>, args, client);
        loggerBot(`Executed dm command: ${commandName}`);
        return;
      }
      const command = client.commands.get(commandName);
      if (!command) return;
      if (command.requiredPermissions) {
        if (!message.member.permissions.has(command.requiredPermissions))
          return replyEmbed(message, {
            title:
              "You don't have the required permissions to use this command!",
            description: `You need the following permissions: ${command.requiredPermissions}`,
            type: "error",
          });
      }
      await command.execute(message as Message<true>, args, client);
      loggerBot(
        `Executed command: ${commandName}`,
        false,
        colorANSI.FG_BRIGHT_WHITE
      );
    } catch (error) {
      loggerBot(`Error executing message command: ${error}`, true);
      replyEmbed(message, {
        title: "Error",
        description: "There was an error executing this command!",
        type: "error",
      });
    }
  });
};
