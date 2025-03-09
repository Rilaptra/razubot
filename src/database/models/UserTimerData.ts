import mongoose, { Schema, model, Model, Document } from "mongoose";
import { UserTimerData } from "../../utils/types";

export interface IUserTimer extends Document, UserTimerData {}

const UserTimerSchema = new Schema({
  name: { type: String, required: true },
  currentCycle: { type: Number, required: true },
  seconds: { type: [Number], required: true },
  cycle: { type: [Number], required: true },
  user: { type: String, required: true },
});

const UserTimer: Model<IUserTimer> =
  mongoose.models.UserTimer || model<IUserTimer>("UserTimer", UserTimerSchema);

export default UserTimer;
