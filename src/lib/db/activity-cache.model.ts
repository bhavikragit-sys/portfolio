import 'server-only';
import mongoose, { Schema, type Model, type Document } from 'mongoose';

export type ActivitySource = 'github' | 'leetcode';

export interface ActivityDay {
  date: string; // YYYY-MM-DD
  count: number;
}

export interface ActivityCacheDocument extends Document {
  source: ActivitySource;
  days: ActivityDay[];
  total: number;
  updatedAt: Date;
}

const ActivityDaySchema = new Schema<ActivityDay>(
  {
    date: { type: String, required: true },
    count: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const ActivityCacheSchema = new Schema<ActivityCacheDocument>(
  {
    source: {
      type: String,
      enum: ['github', 'leetcode'],
      required: true,
      unique: true,
    },
    days: {
      type: [ActivityDaySchema],
      required: true,
      default: [],
    },
    total: {
      type: Number,
      required: true,
      min: 0,
    },
    updatedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    collection: 'activity_cache',
    versionKey: false,
  }
);

export const ActivityCacheModel: Model<ActivityCacheDocument> =
  (mongoose.models.ActivityCache as Model<ActivityCacheDocument> | undefined) ??
  mongoose.model<ActivityCacheDocument>('ActivityCache', ActivityCacheSchema);
