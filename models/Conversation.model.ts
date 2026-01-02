import { Schema, model } from "mongoose";
import { ConversationProps, } from "../types";

const ConversationSchema = new Schema<ConversationProps>(
  {
    type: {
      type: String,
      enum: ["direct", "group"],
      required: true,
    },
    name: String,
    participants: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
    ],
    lastMessage: {
      type: Schema.Types.ObjectId,
      ref: "Message",
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    avatar: {
      type: String,
      default: "",
    },
   
  },
  {
    timestamps: { createdAt: "createAt", updatedAt: "updateAt" },
  }
);

export default model<ConversationProps>("Conversation", ConversationSchema);
