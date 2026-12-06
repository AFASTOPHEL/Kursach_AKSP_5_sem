import { readFileSync } from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { parse } from 'graphql';
import { ApolloServer } from '@apollo/server';
import { startStandaloneServer } from '@apollo/server/standalone';
import { buildSubgraphSchema } from '@apollo/subgraph';
import { authController, AuthContext } from './controllers/authController';

const PORT = Number(process.env.PORT) || 4001;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/auth_db';

async function bootstrap() {
  await mongoose.connect(MONGO_URI);

  const sdl = readFileSync(
    path.join(process.cwd(), 'src', 'schema.graphql'),
    'utf-8'
  );
  const typeDefs = parse(sdl);

  const server = new ApolloServer<AuthContext>({
    schema: buildSubgraphSchema([{ typeDefs, resolvers: authController }])
  });

  const { url } = await startStandaloneServer(server, {
    listen: { port: PORT },
    context: async ({ req }) => {
      const header = req.headers['x-user-id'];
      return {
        userId: Array.isArray(header) ? header[0] : header
      };
    }
  });

  console.log(`Auth service ready at ${url}`);
}

bootstrap().catch((error) => {
  console.error(error);
  process.exit(1);
});