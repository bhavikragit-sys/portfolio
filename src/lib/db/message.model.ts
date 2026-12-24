import 'server-only';
import mongoose, { Schema, type Model, type Document } from 'mongoose';
import { CONTACT_LIMITS } from '@/lib/validation/contact';

export interface MessageDocument extends Document {
  name: string;
  email: string;
  topic?: string;
  message?: string;
  createdAt: Date;
}

const MessageSchema = new Schema<MessageDocument>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: CONTACT_LIMITS.nameMax,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: CONTACT_LIMITS.emailMax,
    },
    topic: {
      type: String,
      required: false,
      trim: true,
      maxlength: CONTACT_LIMITS.topicMax,
    },
    message: {
      type: String,
      required: false,
      default: '',
      trim: true,
      maxlength: CONTACT_LIMITS.messageMax,
    },
    createdAt: {
      type: Date,
      default: Date.now,
      immutable: true,
    },
  },
  {
    collection: 'messages',
    versionKey: false,
  }
);

export const MessageModel: Model<MessageDocument> =
  (mongoose.models.Message as Model<MessageDocument> | undefined) ??
  mongoose.model<MessageDocument>('Message', MessageSchema);
