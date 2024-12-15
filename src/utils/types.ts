import {
  AutocompleteInteraction,
  ChatInputCommandInteraction,
  Client,
  Collection,
  Message,
  PermissionResolvable,
  SlashCommandBuilder,
} from "discord.js";

export interface CommandOptions {
  name: string;
  description: string;
  usage: string;
  category?: "admin" | "member";
  requiredPermissions?: PermissionResolvable;
}

export interface CustomClient extends Client {
  slashCommands: Collection<string, SlashCommand>;
  commands: Collection<string, MessageCommand>;
  triggers: Collection<string, TriggerCommand>;
  dmCommands: Collection<string, MessageCommand>;
}

export interface SlashCommand {
  data: SlashCommandBuilder;
  autocomplete?: (
    interaction: AutocompleteInteraction,
    client: CustomClient
  ) => Promise<void>;
  execute: (
    interaction: ChatInputCommandInteraction,
    client: CustomClient
  ) => Promise<void | any>;
  category?: "admin" | "member";
}

export interface MessageCommand extends CommandOptions {
  execute: (
    message: Message<true>,
    args: string[],
    client: CustomClient
  ) => Promise<void | any>;
}

export interface DMCommand extends CommandOptions {
  execute: (
    message: Message<false>,
    args: string[],
    client: CustomClient
  ) => Promise<void | any>;
}

export interface TriggerCommand {
  name: string;
  execute: (
    message: Message,
    args: string[],
    client: CustomClient
  ) => Promise<void | any>;
}

export interface ErrorResponse {
  message: string;
  code: string;
  status: number;
}
