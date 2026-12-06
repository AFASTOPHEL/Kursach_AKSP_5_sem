import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { GraphQLError } from 'graphql';
import { User } from '../models/User';

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_key';

export interface AuthContext {
  userId?: string;
}

export const authController = {
  Query: {
    me: async (_: unknown, __: unknown, context: AuthContext) => {
      if (!context.userId) {
        throw new GraphQLError('Not authenticated', {
          extensions: { code: 'UNAUTHENTICATED' }
        });
      }

      const user = await User.findById(context.userId);
      if (!user) {
        return null;
      }

      return {
        id: String(user._id),
        email: user.email,
        name: user.name
      };
    }
  },
  Mutation: {
    register: async (
      _: unknown,
      args: { email: string; password: string; name: string }
    ) => {
      const existingUser = await User.findOne({ email: args.email.toLowerCase() });
      if (existingUser) {
        throw new GraphQLError('Email already registered', {
          extensions: { code: 'BAD_USER_INPUT' }
        });
      }

      const passwordHash = await bcrypt.hash(args.password, 10);
      const user = await User.create({
        email: args.email,
        passwordHash,
        name: args.name
      });

      const userId = String(user._id);
      const token = jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' });

      return {
        token,
        user: {
          id: userId,
          email: user.email,
          name: user.name
        }
      };
    },
    login: async (_: unknown, args: { email: string; password: string }) => {
      const user = await User.findOne({ email: args.email.toLowerCase() });
      if (!user) {
        throw new GraphQLError('Invalid credentials', {
          extensions: { code: 'UNAUTHENTICATED' }
        });
      }

      const isValid = await bcrypt.compare(args.password, user.passwordHash);
      if (!isValid) {
        throw new GraphQLError('Invalid credentials', {
          extensions: { code: 'UNAUTHENTICATED' }
        });
      }

      const userId = String(user._id);
      const token = jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' });

      return {
        token,
        user: {
          id: userId,
          email: user.email,
          name: user.name
        }
      };
    }
  },
  User: {
    __resolveReference: async (reference: { id: string }) => {
      const user = await User.findById(reference.id);
      if (!user) {
        return null;
      }

      return {
        id: String(user._id),
        email: user.email,
        name: user.name
      };
    }
  }
};