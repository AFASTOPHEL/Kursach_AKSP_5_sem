import mongoose, { Schema, Document } from 'mongoose';

export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';

export interface ITask extends Document {
  userId: string;
  date: string;
  title: string;
  isCompleted: boolean;
  priority: TaskPriority;
}

const taskSchema = new Schema<ITask>(
  {
    userId: { type: String, required: true, index: true },
    date: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true },
    isCompleted: { type: Boolean, default: false },
    priority: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH'],
      default: 'MEDIUM'
    }
  },
  { timestamps: true }
);

export const Task = mongoose.model<ITask>('Task', taskSchema);