import { GraphQLError } from 'graphql';
import { DiaryEntry, IDiaryEntry } from '../models/DiaryEntry';

export interface DiaryContext {
  userId?: string;
}

function mapEntry(entry: IDiaryEntry) {
  return {
    id: String(entry._id),
    userId: entry.userId,
    date: entry.date,
    title: entry.title,
    content: entry.content,
    mood: entry.mood ?? null,
    createdAt: entry.createdAt.toISOString()
  };
}

function requireUser(context: DiaryContext): string {
  if (!context.userId) {
    throw new GraphQLError('Not authenticated', {
      extensions: { code: 'UNAUTHENTICATED' }
    });
  }
  return context.userId;
}

export const diaryController = {
  Query: {
    diaryEntries: async (
      _: unknown,
      args: { date: string },
      context: DiaryContext
    ) => {
      const userId = requireUser(context);
      const entries = await DiaryEntry.find({ userId, date: args.date }).sort({
        createdAt: -1
      });
      return entries.map(mapEntry);
    }
  },
  Mutation: {
    createDiaryEntry: async (
      _: unknown,
      args: { date: string; title: string; content: string; mood?: string },
      context: DiaryContext
    ) => {
      const userId = requireUser(context);
      const entry = await DiaryEntry.create({
        userId,
        date: args.date,
        title: args.title,
        content: args.content,
        mood: args.mood
      });
      return mapEntry(entry);
    },
    deleteDiaryEntry: async (
      _: unknown,
      args: { id: string },
      context: DiaryContext
    ) => {
      const userId = requireUser(context);
      const result = await DiaryEntry.deleteOne({ _id: args.id, userId });
      return result.deletedCount > 0;
    }
  },
  DiaryEntry: {
    __resolveReference: async (reference: { id: string }) => {
      const entry = await DiaryEntry.findById(reference.id);
      return entry ? mapEntry(entry) : null;
    }
  }
};