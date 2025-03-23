declare namespace NodeJS {
  interface ProcessEnv {
    DISCORD_TOKEN: string;
    CLIENT_ID: string;
    GUILD_ID: string;
    MONGODB_URI: string;
    API_PORT: string;
    GEMINI_API_KEY: string;
    RPC_CLIENT_ID: string | undefined;
    NGROK_URL: string | undefined;
    // Add other environment variables here if you have them
  }
}
