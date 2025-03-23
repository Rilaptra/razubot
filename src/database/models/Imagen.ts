import mongoose, { Schema, Document } from "mongoose";

export interface IImagen extends Document {
  prompt: string;
  timestamp: Date;
  user: mongoose.Types.ObjectId;
  imageUrl: string;
}

const ImagenSchema: Schema = new Schema({
  prompt: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  imageUrl: { type: String, required: true },
});

export default mongoose.model<IImagen>("Imagen", ImagenSchema);
