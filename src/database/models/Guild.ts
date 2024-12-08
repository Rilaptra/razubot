import mongoose from "mongoose";

export interface IGuild extends mongoose.Document {
  guildId: string;
  prefix: string;
  welcomeChannel: string;
  logChannel: string;
  createdAt: Date;
  updatedAt: Date;
}

const GuildSchema = new mongoose.Schema({
  guildId: { type: String, required: true, unique: true },
  prefix: { type: String, default: "." },
  welcomeChannel: { type: String, default: null },
  logChannel: { type: String, default: null },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

const Guild: mongoose.Model<IGuild> =
  mongoose.models.Guild || mongoose.model<IGuild>("Guild", GuildSchema);

export default Guild;
