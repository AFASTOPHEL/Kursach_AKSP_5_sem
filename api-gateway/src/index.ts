import jwt from 'jsonwebtoken';
import { ApolloServer } from '@apollo/server';
import { startStandaloneServer } from '@apollo/server/standalone';
import {
  ApolloGateway,
  IntrospectAndCompose,
  RemoteGraphQLDataSource,
  GraphQLDataSourceProcessOptions
} from '@apollo/gateway';

const PORT = Number(process.env.PORT) || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_key';

const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://localhost:4001';
const DIARY_SERVICE_URL = process.env.DIARY_SERVICE_URL || 'http://localhost:4002';
const PLANNER_SERVICE_URL = process.env.PLANNER_SERVICE_URL || 'http://localhost:4003';

type GatewayContext = {
  userId?: string;
};

class AuthenticatedDataSource extends RemoteGraphQLDataSource<GatewayContext> {
  willSendRequest({ request, context }: GraphQLDataSourceProcessOptions<GatewayContext>) {
    if (context.userId && request.http) {
      request.http.headers.set('x-user-id', context.userId);
    }
  }
}

function extractUserId(authHeader?: string): string | undefined {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return undefined;
  }

  const token = authHeader.slice(7);
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { userId?: string };
    return payload.userId;
  } catch {
    return undefined;
  }
}

async function bootstrap() {
  const gateway = new ApolloGateway({
    supergraphSdl: new IntrospectAndCompose({
      subgraphs: [
        { name: 'auth', url: AUTH_SERVICE_URL },
        { name: 'diary', url: DIARY_SERVICE_URL },
        { name: 'planner', url: PLANNER_SERVICE_URL }
      ]
    }),
    buildService({ url }) {
      return new AuthenticatedDataSource({ url });
    }
  });

  const server = new ApolloServer<GatewayContext>({
    gateway
  });

  const { url } = await startStandaloneServer(server, {
    listen: { port: PORT },
    context: async ({ req }) => {
      const authHeader = req.headers.authorization;
      return {
        userId: extractUserId(Array.isArray(authHeader) ? authHeader[0] : authHeader)
      };
    }
  });

  console.log(`API Gateway ready at ${url}`);
}

bootstrap().catch((error) => {
  console.error(error);
  process.exit(1);
});