import {
  AutocompleteInteraction,
  ButtonBuilder,
  ButtonInteraction,
  CacheType,
  ChatInputCommandInteraction,
  Client,
  Collection,
  ContextMenuCommandBuilder,
  Interaction,
  Message,
  MessageContextMenuCommandInteraction,
  PermissionResolvable,
  SlashCommandBuilder,
  StringSelectMenuInteraction,
  UserContextMenuCommandInteraction,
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
  contextCommands: Collection<string, ContextCommand>;
  commands: Collection<string, MessageCommand>;
  triggers: Collection<string, TriggerCommand>;
  dmCommands: Collection<string, DMCommand>;
  timer: Collection<string, UserTimerData>;
  buttonComponents: Collection<string, ButtonComponent>;
  selectMenuComponents: Collection<string, SelectMenuComponent>;
}

export interface TimerData {
  name: string;
  cycle: number[];
}
export interface UserTimerData extends TimerData {
  currentCycle: number;
  seconds: number[];
  user: string;
}

export type MessageCommand = CommandOptions & {
  execute: (
    message: Message<true>,
    args: string[],
    client: CustomClient
  ) => Promise<void | any>;
};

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

export interface SlashCommand {
  data: SlashCommandBuilder;
  autocomplete?: (
    interaction: AutocompleteInteraction,
    client: CustomClient
  ) => Promise<void>;
  execute: (
    interaction: ChatInputCommandInteraction,
    client: CustomClient
  ) => Promise<void>;
  category?: "admin" | "member";
}

export interface ContextCommand {
  data: ContextMenuCommandBuilder;
  category?: "message" | "user";
  isAdmin?: boolean;
}
export interface ContextMessageCommand extends ContextCommand {
  execute: (
    interaction: MessageContextMenuCommandInteraction<CacheType>,
    client: CustomClient
  ) => Promise<void>;
}

export interface ContextUserCommand extends ContextCommand {
  execute: (
    Interaction: UserContextMenuCommandInteraction<CacheType>,
    client: CustomClient
  ) => Promise<void>;
}

export interface ButtonComponent {
  customId: string;
  execute: (
    interaction: ButtonInteraction,
    client: CustomClient
  ) => Promise<void>;
}

export interface SelectMenuComponent {
  customId: string;
  execute: (
    interaction: StringSelectMenuInteraction,
    client: CustomClient
  ) => Promise<void>;
}
