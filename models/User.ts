import { Schema, model, models, type InferSchemaType } from "mongoose";

const UserSchema = new Schema(
  {
    firebaseUid: { type: String, required: true, unique: true, index: true },
    email: { type: String, required: true },
    name: { type: String, required: true },
    role: {
      type: String,
      enum: ["buyer", "seller", "hub_operator"],
      required: true,
    },
    phone: { type: String, required: false },
    address: { type: String, required: false },
    avatarUrl: { type: String, required: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export type UserDoc = InferSchemaType<typeof UserSchema> & { _id: string };

export const User = models.User || model("User", UserSchema);
