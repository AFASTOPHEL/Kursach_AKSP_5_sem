import mongoose, { Schema, Document } from 'mongoose';

export interface IDiaryEntry extends Document {
  userId: string;
  date: string;
  title: string;
  content: string;
  mood?: string;
  createdAt: Date;
}

const diaryEntrySchema = new Schema<IDiaryEntry>(
  {
    userId: { type: String, required: true, index: true },
    date: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true },
    content: { type: String, required: true },
    mood: { type: String, trim: true }
  },
  { timestamps: true }
);

export const DiaryEntry = mongoose.model<IDiaryEntry>('DiaryEntry', diaryEntrySchema);