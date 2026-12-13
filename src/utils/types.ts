import type {
  AutocompleteInteraction,
  ButtonInteraction,
  CacheType,
  ChatInputCommandInteraction,
  Client,
  Collection,
  ContextMenuCommandBuilder,
  Message,
  MessageContextMenuCommandInteraction,
  PermissionResolvable,
  SlashCommandBuilder,
  StringSelectMenuInteraction,
  UserContextMenuCommandInteraction,
} from "discord.js";
import type { DaemonScheduler } from "../services/scheduler";

export interface CommandOptions {
  name: string;
  description: string;
  usage: string;
  example?: string;
  category?: "admin" | "member";
  isAdmin?: boolean;
  requiredPermissions?: PermissionResolvable;
  permissions?: PermissionResolvable[];
}

export interface CustomClient extends Client {
  slashCommands: Collection<string, SlashCommand>;
  contextCommands: Collection<string, ContextCommand>;
  commands: Collection<string, MessageCommand>;
  triggers: Collection<string, TriggerCommand>;
  dmCommands: Collection<string, DMCommand>;
  buttonComponents: Collection<string, ButtonComponent>;
  selectMenuComponents: Collection<string, SelectMenuComponent>;
  scheduler: DaemonScheduler;
  apiServer?: Bun.Server<undefined>;
  statsInterval?: ReturnType<typeof setInterval>;
  stopRpc?: () => void;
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
    client: CustomClient,
  ) => Promise<unknown>;
};

export interface DMCommand extends CommandOptions {
  execute: (
    message: Message<false>,
    args: string[],
    client: CustomClient,
  ) => Promise<unknown>;
}

export interface TriggerCommand {
  name: string;
  execute: (
    message: Message,
    args: string[],
    client: CustomClient,
  ) => Promise<unknown>;
}

export interface SlashCommand {
  data: Pick<SlashCommandBuilder, "name" | "description" | "toJSON">;
  autocomplete?: (
    interaction: AutocompleteInteraction,
    client: CustomClient,
  ) => Promise<unknown>;
  execute: (
    interaction: ChatInputCommandInteraction,
    client: CustomClient,
  ) => Promise<unknown>;
  category?: "admin" | "member";
  isAdmin?: boolean;
}

export interface ContextCommand {
  data: ContextMenuCommandBuilder;
  category?: "message" | "user";
  isAdmin?: boolean;
}

export interface ContextMessageCommand extends ContextCommand {
  execute: (
    interaction: MessageContextMenuCommandInteraction,
    client: CustomClient,
  ) => Promise<unknown>;
}

export interface ContextUserCommand extends ContextCommand {
  execute: (
    interaction: UserContextMenuCommandInteraction<CacheType>,
    client: CustomClient,
  ) => Promise<unknown>;
}

export interface ButtonComponent {
  customId: string;
  execute: (
    interaction: ButtonInteraction,
    client: CustomClient,
  ) => Promise<unknown>;
}

export interface SelectMenuComponent {
  customId: string;
  execute: (
    interaction: StringSelectMenuInteraction,
    client: CustomClient,
  ) => Promise<unknown>;
}
