import { ChannelType, Message } from "discord.js";
import { config } from "../config";
import {
  colorANSI,
  createErrorEmbed,
  loggerBot,
  parseArgs,
} from "../utils/Utils";
import { CustomClient } from "../utils/types";

export default (client: CustomClient): void => {
  client.on("messageCreate", async (message: Message) => {
    if (message.author.bot)
      // TODO: webhook detector function
      return;

    if (!message.content.startsWith(config.prefix)) {
      // TODO: custom trigger commands function
      return client.triggers.forEach((command) => {
        if (message.content.startsWith(command.name)) {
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

    try {
      if (
        !message.member ||
        !message.guild ||
        message.channel.type === ChannelType.DM
      ) {
        // TODO: handle dm commands
        const dmCommand = client.dmCommands.get(commandName);
        if (!dmCommand) return;
        await dmCommand.execute(message, args, client);
        loggerBot(`Executed dm command: ${commandName}`);
        return;
      }
      const command = client.commands.get(commandName);
      if (!command) return;
      if (command.requiredPermissions) {
        if (!message.member.permissions.has(command.requiredPermissions))
          return message.reply({
            embeds: [
              createErrorEmbed({
                message:
                  "You don't have the required permissions to use this command!",
                code: "PERMISSIONS_ERROR",
                status: 403,
              }),
            ],
          });
      }
      await command.execute(message, args, client);
      loggerBot(
        `Executed command: ${commandName}`,
        false,
        colorANSI.FG_BRIGHT_WHITE
      );
    } catch (error) {
      loggerBot(`Error executing message command: ${error}`, true);
      const errorEmbed = createErrorEmbed({
        message: "There was an error executing this command!",
        code: "COMMAND_ERROR",
        status: 500,
      });

      await message.reply({ embeds: [errorEmbed] });
    }
  });
};
