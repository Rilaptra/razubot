import {
  ContextMenuCommandBuilder,
  ApplicationCommandType,
  MessageContextMenuCommandInteraction,
  Client,
  EmbedBuilder,
} from "discord.js";
import { ContextMessageCommand } from "../../../../utils/types";
import { GoogleGenerativeAI } from "@google/generative-ai";

export = {
  data: new ContextMenuCommandBuilder().setName("Translate").setType(3),
  execute: async (interaction, client) => {
    if (!interaction.channel?.isSendable()) return;
    try {
      const reply = await interaction.deferReply({ ephemeral: true });
      if (!process.env.GEMINI_API_KEY) {
        return reply.edit({
          content: "Please set the GEMINI_API_KEY environment variable.",
        });
      }
      const targetMessage = await interaction.channel.messages.fetch(
        interaction.targetId
      );
      const { content, embeds } = targetMessage;

      const genai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
      const model = genai.getGenerativeModel({
        model: "gemini-2.0-flash-exp",
        systemInstruction: `You are a translator from any language to Indonesia. Your task is to translate the following text given by user. DON'T MAKE ANY CHANGE IN THE TRANSLATION, USER PROMPT FORMAT, AND YOU MUST GIVE OUTPUT FORMAT AS SAME AS GIVEN USER PROMPT FORMAT WITHOUT ANY ADDITIONAL INFORMATION.`,
      });
      const translated = {
        content: "",
        embed: [] as string[],
      };
      if (content) {
        try {
          const contentResult = await model.generateContent(content);
          if (contentResult.response.candidates?.[0].content.parts[0].text) {
            translated.content =
              contentResult.response.candidates?.[0].content.parts[0].text;
          }
        } catch (error) {
          console.error("Error translating content:", error);
          await reply.edit({
            content: "An error occurred while translating the content.",
          });
          return;
        }
      }

      if (embeds.length > 0) {
        for (const embed of embeds) {
          if (!embed.description) continue;
          try {
            const embedResult = await model.generateContent(embed.description);
            if (embedResult.response.candidates?.[0].content.parts[0].text) {
              translated.embed.push(
                embedResult.response.candidates?.[0].content.parts[0].text
              );
            }
          } catch (error) {
            console.error("Error translating embed:", error);
            await reply.edit({
              content: "An error occurred while translating one of the embeds.",
            });
            return;
          }
        }
      }

      const finalEmbeds = embeds.map((embed, index) => {
        const newEmbed = new EmbedBuilder(embed.data);
        if (translated.embed[index] !== undefined) {
          newEmbed.setDescription(translated.embed[index]);
        }
        return newEmbed.toJSON();
      });

      const replyOptions: {
        content?: string;
        embeds: any[];
      } = {
        embeds: finalEmbeds,
      };

      if (translated.content) {
        replyOptions.content = translated.content;
      } else if (finalEmbeds.length === 0) {
        replyOptions.content = "No translatable content found in this message.";
      }

      await reply.edit(replyOptions);
    } catch (error) {
      console.error("General error:", error);
    }
  },
} as ContextMessageCommand;
