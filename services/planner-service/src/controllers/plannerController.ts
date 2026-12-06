import { GraphQLError } from 'graphql';
import { Task, ITask, TaskPriority } from '../models/Task';

export interface PlannerContext {
  userId?: string;
}

function mapTask(task: ITask) {
  return {
    id: String(task._id),
    userId: task.userId,
    date: task.date,
    title: task.title,
    isCompleted: task.isCompleted,
    priority: task.priority
  };
}

function requireUser(context: PlannerContext): string {
  if (!context.userId) {
    throw new GraphQLError('Not authenticated', {
      extensions: { code: 'UNAUTHENTICATED' }
    });
  }
  return context.userId;
}

export const plannerController = {
  Query: {
    tasks: async (
      _: unknown,
      args: { date: string },
      context: PlannerContext
    ) => {
      const userId = requireUser(context);
      const tasks = await Task.find({ userId, date: args.date }).sort({
        createdAt: 1
      });
      return tasks.map(mapTask);
    }
  },
  Mutation: {
    createTask: async (
      _: unknown,
      args: { date: string; title: string; priority?: TaskPriority },
      context: PlannerContext
    ) => {
      const userId = requireUser(context);
      const task = await Task.create({
        userId,
        date: args.date,
        title: args.title,
        priority: args.priority ?? 'MEDIUM'
      });
      return mapTask(task);
    },
    toggleTaskStatus: async (
      _: unknown,
      args: { id: string },
      context: PlannerContext
    ) => {
      const userId = requireUser(context);
      const task = await Task.findOne({ _id: args.id, userId });
      if (!task) {
        throw new GraphQLError('Task not found', {
          extensions: { code: 'NOT_FOUND' }
        });
      }
      task.isCompleted = !task.isCompleted;
      await task.save();
      return mapTask(task);
    },
    deleteTask: async (
      _: unknown,
      args: { id: string },
      context: PlannerContext
    ) => {
      const userId = requireUser(context);
      const result = await Task.deleteOne({ _id: args.id, userId });
      return result.deletedCount > 0;
    }
  },
  Task: {
    __resolveReference: async (reference: { id: string }) => {
      const task = await Task.findById(reference.id);
      return task ? mapTask(task) : null;
    }
  }
};