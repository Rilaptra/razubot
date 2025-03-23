<h1 align="center">🤖 Razu Bot - Erzy.sh 🛒✨</h1>

<p align="center">
  <img src="https://img.shields.io/badge/Made%20with-discord.js-blueviolet?style=for-the-badge&logo=discord" alt="Made with discord.js"/>
  <img src="https://img.shields.io/badge/Styled%20with-TypeScript-teal?style=for-the-badge&logo=typescript" alt="Styled with TypeScript"/>
  <img src="https://img.shields.io/badge/Database-MongoDB-green?style=for-the-badge&logo=mongodb" alt="Database MongoDB"/>
    <img src="https://img.shields.io/badge/API-Google%20Generative%20AI-yellow?style=for-the-badge&logo=google" alt="Google Generative AI"/>
  <img src="https://img.shields.io/badge/By-Erzy.sh-orange?style=for-the-badge" alt="By Erzy.sh"/>
</p>

<br/>

👋 Hello everyone! This is a Discord bot created by **[Erzy.sh](https://github.com/Rilaptra)**! 🎉

This bot is designed to assist with Growtopia Lua script sales and includes features like reminders, AI integration, and server statistics. 🤖

---

## 📝 About This Discord Bot 🛍️

This bot is like a digital assistant for the server, primarily focused on Growtopia Lua scripts.🚀 It helps with:

- **Managing commands:** Various command types to interact with the bot. 🤝
- **Setting and delivering reminders:** Helps users remember tasks. ⏰
- **Providing information:** Server statistics and help with commands. ℹ️
- **AI interaction:** Using Google's Gemini for text and image prompts. ✨
- **LaTeX rendering:** Converting LaTeX formulas to images. ➕

It's all about making server interactions **cooler, more efficient, and definitely more fun!** 😎✨

---

## 🌟 Key Features ✨

This bot has a bunch of cool features:

### 👤 Command Management

- **Slash Commands:** Modern, intuitive commands. ✅
- **Message Commands:** Traditional, prefix-based commands. ⌨️
- **Context Menu Commands:** Right-click actions for users and messages. 🖱️
- **DM Commands:** Commands that work in direct messages. 💬
- **Trigger Commands:** Commands triggered by specific phrases. 🗣️
- **Autocomplete:** Suggestions for slash command options. 📝

### 🔔 Reminders

- **Flexible Scheduling:** Set reminders for specific dates/times or relative durations. 📅
- **Reminder Management:** List and manage your active reminders. 🗂️
- **DM Delivery:** Reminders are sent directly to the user via DM. ✉️
- **Persistence:** Reminders are stored in MongoDB, so they persist even if the bot restarts. 💾
- **Admin Reset:** Admins can reset all reminders. 👮

### ✨ AI Integration (Gemini)

- **Gemini-2.0-Flash Exp:** Uses Google's powerful Gemini model. 🧠
- **Text and Image Prompts:** Ask questions or provide images for processing. 🖼️
- **Long Response Handling:** Splits long AI responses into multiple messages. 📄📄📄
- **Token Usage:** Displays the number of tokens used by the AI. 🪙

### ➕ LaTeX Rendering

- **PNG and SVG:** Generate images of LaTeX formulas in both formats. 🖼️
- **Message Command:** Use a command to render formulas. ⌨️
- **Context Menu Integration:** Right-click on messages containing LaTeX to download images.🖱️
- **Button Interaction:** Interactive way to download.

### 🕒 Timer

- **Pomodoro and Ultradian Techniques:** Support for popular time management methods.
- **Configurable Cycles:** Define work and rest intervals.
- **Persistent Timers:** Timers persist across bot restarts.
- **User-Specific Timers:** Each user can have their own timer running.
- **DM Notifications:** Get notified when it's time to switch between work and rest.

### 📊 Server Statistics

- **Real-time Tracking:** Monitors member counts, roles, and RDP stats. 📈
- **Regular Updates:** Updates the statistics every 5 minutes. ⏱️
- **Dedicated Channels:** Displays stats in specific channels. 📺

### 🗄️ Database (MongoDB)

- **Persistent Storage:** Uses MongoDB to store reminders. 💾

### 🌐 API Server (Express.js)

- **Basic API:** Provides an endpoint for fetching channel information. 📡

### ℹ️ Help Commands

- **Comprehensive Help:** Detailed help for all command types. ❓
- **Categorization:** Commands are grouped by category (Admin, Member). 🗂️
- **Command Details:** Shows usage and descriptions for each command. 📝
- **Select Menu Interaction:** Interactive way to get specific commands.

---

## 🛠️ Technologies Used 💻🚀

This bot is built with modern and powerful technologies:

- **discord.js:** A Node.js library for interacting with the Discord API. 🤖
- **TypeScript:** Adds static typing to JavaScript for improved code quality and maintainability. ⌨️
- **Node.js:** JavaScript runtime environment. 🚀
- **MongoDB:** NoSQL database for storing reminders. 🗄️
- **Mongoose:** ODM for MongoDB. 🧰
- **Express.js:** Web framework for the API server. 🌐
- **axios:** Promise-based HTTP client for making requests. 📡
- **@google/generative-ai:** Library for interacting with Gemini. ✨
- **discord-rpc:** Enables Discord Rich Presence for the bot.
- **dotenv:** Loads environment variables.

---

## 🚀 Getting Started 👇

1.  **Clone the Repository:**

    ```bash
    git clone https://github.com/Rilaptra/discord-bot.git # Replace with your actual repository URL
    cd discord-bot
    ```

2.  **Install Dependencies:**

    ```bash
    npm install
    ```

3.  **Create a `.env` file:**

    Create a `.env` file in the root directory and add the following environment variables:

    ```
    DISCORD_TOKEN=<your_bot_token>
    CLIENT_ID=<your_bot_client_id>
    GUILD_ID=<your_guild_id>
    MONGODB_URI=<your_mongodb_connection_string>
    API_PORT=<port_for_api_server>  # Optional, defaults to 3000
    GEMINI_API_KEY=<your_gemini_api_key>
    RPC_CLIENT_ID=<your_rpc_client_id> # Optional, for Discord Rich Presence
    ```

    Replace the placeholders with your actual values.

4.  **Compile TypeScript:**

    ```bash
    npx tsc
    ```

5.  **Run the Bot:**

    ```bash
    node dist/index.js
    ```

    or

    ```bash
    npm start
    ```

---

## 🗂️ Project Structure 📂

The project is well-organized to keep things modular and maintainable. Here's a breakdown:

```
discord-bot/
├── src/
│   ├── api/                # Express.js API endpoints
│   │   ├── channel/        # Channel-related endpoints
│   │   └── database/       # Database-related endpoints (placeholder)
│   ├── commands/           # Discord command handlers
│   │   ├── context/        # Context menu commands
│   │   ├── dm/             # DM commands
│   │   ├── message/        # Message commands
│   │   ├── slash/          # Slash commands
│   │   └── trigger/        # Trigger commands
│   ├── components/         # Interactive component handlers
│   │   ├── buttons/        # Button components
│   │   └── selectMenus/    # Select menu components
│   ├── database/           # Database models and connection
│   │   └── models/         # Mongoose models (Guild, Reminder)
│   ├── events/             # Discord event handlers
│   ├── functions/          # Utility functions
│   ├── utils/              # Utility types and functions
│   │   ├── types.ts        # TypeScript types
│   │   ├── Utils.ts        # Utility functions (date, string, logging, embeds)
│   │   └── instruction.md  # system instruction
│   ├── config.ts           # Configuration settings
│   ├── env.d.ts            # Environment variable declarations
│   ├── express.d.ts        # Express Request interface extension
│   └── index.ts            # Main entry point
├── package.json            # npm package file
└── README.md               # This file!
```

---

## 🤝 Contributions Welcome! 🙏

Contributions are very welcome! If you have a cool feature idea, find a bug, or want to help develop the bot, feel free to:

1.  **Fork** the repository.
2.  Create a new **branch** for your feature or bug fix.
3.  Implement your changes and **commit** with clear and descriptive messages.
4.  Create a **Pull Request**!

---

## 🧑‍🎓 Developer 😎

Created by:

- **Erzy.sh** (**[Rilaptra](https://github.com/Rilaptra)**)
