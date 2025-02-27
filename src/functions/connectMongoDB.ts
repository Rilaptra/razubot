import mongoose from "mongoose";
import { loggerBot } from "../utils/Utils";

export async function connectMongoDB(mongoUri: string) {
  mongoose
    .connect(mongoUri, { dbName: "discordbot" })
    .then(() => {
      const db = mongoose.connection;
      db.collection("reminders");
      loggerBot("Connected to MongoDB");
    })
    .catch((error) => loggerBot(`MongoDB connection error: ${error}`, true));
}
