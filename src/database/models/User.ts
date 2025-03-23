import mongoose, { Schema, Document } from "mongoose";

export interface IUser extends Document {
  userId: string;
  username: string;
  image_generated: mongoose.Types.ObjectId[];
}

const UserSchema: Schema = new Schema({
  userId: { type: String, required: true, unique: true },
  username: { type: String, required: true },
  image_generated: [{ type: Schema.Types.ObjectId, ref: "Imagen" }],
});

export default mongoose.model<IUser>("User", UserSchema);
