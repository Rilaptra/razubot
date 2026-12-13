declare module "bun" {
  interface Env {
    DISCORD_TOKEN: string;
    CLIENT_ID: string;
    GUILD_ID?: string;
    API_PORT?: string;
    API_SECRET?: string;
    DB_PATH?: string;
    BOT_PREFIX?: string;
    OWNER_ID?: string;
    GEMINI_API_KEY?: string;
    GEMINI_API_VERSION?: string;
    GEMINI_MODEL?: string;
    GEMINI_FAST_MODEL?: string;
    GEMINI_IMAGE_MODEL?: string;
    RPC_CLIENT_ID?: string;
    NGROK_URL?: string;
    ENABLE_STATS?: string;
    REGISTER_GLOBAL?: string;
    FORCE_REGISTER?: string;
  }
}

export {};
