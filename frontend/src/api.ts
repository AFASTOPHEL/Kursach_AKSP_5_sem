const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/';

export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';

export interface User {
  id: string;
  email: string;
  name: string;
}

export interface AuthPayload {
  token: string;
  user: User;
}

export interface DiaryEntry {
  id: string;
  date: string;
  title: string;
  content: string;
  mood: string | null;
  createdAt: string;
}

export interface Task {
  id: string;
  date: string;
  title: string;
  isCompleted: boolean;
  priority: TaskPriority;
}

export interface DashboardData {
  me: User | null;
  diaryEntries: DiaryEntry[];
  tasks: Task[];
}

interface GraphQLResponse<T> {
  data?: T;
  errors?: Array<{ message: string }>;
}

export async function graphqlRequest<T>(
  query: string,
  variables?: Record<string, unknown>,
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(API_URL, {
    method: 'POST',
    headers,
    body: JSON.stringify({ query, variables })
  });

  const json: GraphQLResponse<T> = await response.json();

  if (json.errors && json.errors.length > 0) {
    throw new Error(json.errors[0].message);
  }

  if (!json.data) {
    throw new Error('Empty response from server');
  }

  return json.data;
}