<h1 align="center">🤖 Discord Bot - Erzy.sh 🛒✨</h1>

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

- **`src/`**: Contains all the source code.
  - **`api/`**: Express.js API endpoints for interacting with the bot from external services.
    - **`channel/`**: Endpoints related to Discord channels (e.g., fetching channel info). `channel.ts` handles GET requests for channel data by ID, with error handling for not-found channels and sendability checks.
    - **`database/`**: (Placeholder) Endpoints for interacting with the database. Currently just returns the method and ID from the request.
  - **`commands/`**: All the Discord command handlers.
    - **`context/`**: Context menu commands (right-click actions).
      - **`message/`**: Context commands for messages. `download-rumus.ts` lets users download LaTeX formulas from messages as PNG or SVG. `resend.ts` resends a message's content, embeds, and attachments.
      - **`user/`**: Context commands for users. `info.ts` displays detailed user information in an embed.
    - **`dm/`**: Commands that work in direct messages with the bot. `help.ts` redirects to the message command's help.
    - **`message/`**: Traditional text-based commands (using a prefix).
      - **`admin/`**: Administrative commands requiring specific permissions. Includes commands for banning (`ban.ts`), kicking (`kick.ts`), locking/unlocking channels (`lockchannel.ts`, `unlockchannel.ts`), muting/unmuting (`mute.ts`, `unmute.ts`), adding buyer roles (`p.ts`), purging messages (`purge.ts`), removing warnings (`removewarn.ts`), resetting reminders (`resetreminders.ts`), setting nicknames (`setnick.ts`), setting slowmode (`slowmode.ts`), stealing emojis (`steal.ts`), timing out users (`timeout.ts`), unbanning users (`unban.ts`), and warning users (`warn.ts`).
      - **`member/`**: Commands available to all server members. Includes AI interaction (`ai.ts`), command list (`commands.ts`), emoji information and renaming (`emoji.ts`), help (`help.ts`), reminder setting and listing (`reminder.ts`, `reminders.ts`), and LaTeX formula rendering (`rumus.ts`).
    - **`slash/`**: Modern slash commands (using `/`).
      - **`admin/`**: `resetreminders.ts` (same as message command counterpart, with permission checks).
      - **`member/`**: `help.ts` (provides help, with autocomplete), `reminder.ts` (sets reminders, with date autocomplete), and `reminders.ts` (lists reminders).
    - **`trigger/`**: Commands activated by specific phrases (not using the prefix). `+rep.ts` handles the "+rep" trigger, designed for acknowledging script purchases.
  - **`components/`**: Handlers for interactive components (buttons, select menus).
    - **`buttons/`**: Button interactions. `png.ts` and `svg.ts` handle downloading LaTeX formulas as PNG and SVG images, respectively.
    - **`selectMenus/`**: Select menu interactions. `commands.ts` shows details for a selected command.
  - **`database/`**: Handles database interactions and models.
    - **`models/`**: Mongoose models for database schemas. `Guild.ts` defines the schema for guild-specific settings. `Reminder.ts` defines the schema for storing reminders.
  - **`events/`**: Discord event handlers (e.g., what to do when a message is created). `interactionCreate.ts` handles all interaction types (slash commands, autocomplete, context menus, buttons, select menus). `messageCreate.ts` handles message creation, including command parsing and trigger command execution. `ready.ts` handles bot startup, setting presence, loading reminders, and initializing server statistics.
  - **`functions/`**: Reusable utility functions. `connectMongoDB.ts` connects to the MongoDB database. `loadCommands.ts` loads commands from files. `loadComponents.ts` loads interactive components. `loadContextCommands.ts` loads context menu commands. `loadEvents.ts` loads event handlers. `loadReminders.ts` loads saved reminders from the database and sets timeouts for them. `serverStatistic.ts` fetches and displays server statistics (member counts, roles, RDP info) in designated channels. `setupRest.ts` registers slash and context commands with Discord. `startApiServer.ts` starts the Express.js API server.
  - **`utils/`**: Types, constants, and helper functions.
    - **`types.ts`**: TypeScript type definitions for commands, components, and the extended client.
    - **`Utils.ts`**: Utility functions for date formatting, argument parsing, string truncation, ANSI color codes, logging, and creating/sending embed messages.
    - **`instruction.md`**: system instruction.
  - **`config.ts`**: Configuration settings (prefix, embed color, owner ID, etc.).
  - **`env.d.ts`**: TypeScript declaration file for environment variables.
  - **`express.d.ts`**: Extends the Express `Request` interface to include the `client` property.
  - **`index.ts`**: The main entry point of the bot. Initializes the client, loads commands/events/components, connects to the database, starts the API server, and logs in to Discord.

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
