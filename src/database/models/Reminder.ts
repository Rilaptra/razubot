import mongoose, { Schema, model, Model, Document } from "mongoose";

export interface IReminder extends Document {
  date: string;
  task: string;
  user: string;
}

const ReminderSchema = new Schema({
  date: { type: String, required: true },
  task: { type: String, required: true },
  user: { type: String, required: true },
});

const Reminder: Model<IReminder> =
  mongoose.models.Reminder || model<IReminder>("Reminder", ReminderSchema);

export default Reminder;
