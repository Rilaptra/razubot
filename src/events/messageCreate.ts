import { ChannelType, Events, type Message } from "discord.js";
import { config } from "../config";
import type { CustomClient } from "../utils/types";
import { ansi, loggerBot, parseArgs, replyEmbed } from "../utils/Utils";

export default (client: CustomClient): void => {
  client.on(Events.MessageCreate, async (message: Message) => {
    if (message.author.bot) return;

    if (!message.content.startsWith(config.prefix)) {
      const lowered = message.content.toLowerCase();
      for (const trigger of client.triggers.values()) {
        if (lowered.startsWith(trigger.name)) {
          try {
            await trigger.execute(
              message,
              message.content.split(/\s+/),
              client,
            );
            loggerBot(`Executed trigger: ${trigger.name}`);
          } catch (error) {
            loggerBot(
              `Error executing trigger ${trigger.name}: ${error}`,
              true,
            );
          }
          return;
        }
      }
      return;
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
        const dmCommand = client.dmCommands.get(commandName);
        if (!dmCommand) return;
        await dmCommand.execute(message as Message<false>, args, client);
        loggerBot(`Executed DM command: ${commandName}`);
        return;
      }

      const command = client.commands.get(commandName);
      if (!command) return;

      const permsToCheck =
        command.permissions && command.permissions.length > 0
          ? command.permissions
          : command.requiredPermissions;

      if (permsToCheck && !message.member.permissions.has(permsToCheck)) {
        await replyEmbed(message, {
          title: "Missing Permissions",
          description:
            "You don't have the required permissions to use this command!",
          type: "error",
        });
        return;
      }

      await command.execute(message as Message<true>, args, client);
      loggerBot(`${ansi.white}Executed command: ${commandName}${ansi.reset}`);
    } catch (error) {
      loggerBot(
        `Error executing message command "${commandName}": ${error}`,
        true,
      );
      await replyEmbed(message, {
        title: "Error",
        description: "There was an error executing this command!",
        type: "error",
      }).catch(() => {});
    }
  });
};
