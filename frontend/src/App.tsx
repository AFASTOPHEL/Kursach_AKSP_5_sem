import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  AuthPayload,
  DashboardData,
  DiaryEntry,
  graphqlRequest,
  Task,
  TaskPriority,
  User
} from './api';

const REGISTER_MUTATION = `
  mutation Register($email: String!, $password: String!, $name: String!) {
    register(email: $email, password: $password, name: $name) {
      token
      user { id email name }
    }
  }
`;

const LOGIN_MUTATION = `
  mutation Login($email: String!, $password: String!) {
    login(email: $email, password: $password) {
      token
      user { id email name }
    }
  }
`;

const DASHBOARD_QUERY = `
  query Dashboard($date: String!) {
    me { id email name }
    diaryEntries(date: $date) { id date title content mood createdAt }
    tasks(date: $date) { id date title isCompleted priority }
  }
`;

const CREATE_ENTRY_MUTATION = `
  mutation CreateDiaryEntry($date: String!, $title: String!, $content: String!, $mood: String) {
    createDiaryEntry(date: $date, title: $title, content: $content, mood: $mood) {
      id date title content mood createdAt
    }
  }
`;

const DELETE_ENTRY_MUTATION = `
  mutation DeleteDiaryEntry($id: ID!) {
    deleteDiaryEntry(id: $id)
  }
`;

const CREATE_TASK_MUTATION = `
  mutation CreateTask($date: String!, $title: String!, $priority: TaskPriority) {
    createTask(date: $date, title: $title, priority: $priority) {
      id date title isCompleted priority
    }
  }
`;

const TOGGLE_TASK_MUTATION = `
  mutation ToggleTask($id: ID!) {
    toggleTaskStatus(id: $id) {
      id date title isCompleted priority
    }
  }
`;

const DELETE_TASK_MUTATION = `
  mutation DeleteTask($id: ID!) {
    deleteTask(id: $id)
  }
`;

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  LOW: 'Низкий',
  MEDIUM: 'Средний',
  HIGH: 'Высокий'
};

function getTodayDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'));
  const [user, setUser] = useState<User | null>(null);
  const [isRegister, setIsRegister] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');

  const [date, setDate] = useState<string>(getTodayDate);
  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [entryTitle, setEntryTitle] = useState('');
  const [entryContent, setEntryContent] = useState('');
  const [entryMood, setEntryMood] = useState('');

  const [taskTitle, setTaskTitle] = useState('');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('MEDIUM');

  const handleLogout = useCallback(() => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    setEntries([]);
    setTasks([]);
    setError(null);
  }, []);

  const loadDashboard = useCallback(async () => {
    if (!token) {
      return;
    }

    try {
      setError(null);
      const data = await graphqlRequest<DashboardData>(DASHBOARD_QUERY, { date }, token);
      setUser(data.me);
      setEntries(data.diaryEntries);
      setTasks(data.tasks);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Ошибка загрузки данных';
      if (message === 'Not authenticated') {
        handleLogout();
      } else {
        setError(message);
      }
    }
  }, [token, date, handleLogout]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function handleAuth(e: FormEvent) {
    e.preventDefault();
    setError(null);

    try {
      if (isRegister) {
        const data = await graphqlRequest<{ register: AuthPayload }>(REGISTER_MUTATION, {
          email,
          password,
          name
        });
        localStorage.setItem('token', data.register.token);
        setToken(data.register.token);
        setUser(data.register.user);
      } else {
        const data = await graphqlRequest<{ login: AuthPayload }>(LOGIN_MUTATION, {
          email,
          password
        });
        localStorage.setItem('token', data.login.token);
        setToken(data.login.token);
        setUser(data.login.user);
      }
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка авторизации');
    }
  }

  async function handleCreateEntry(e: FormEvent) {
    e.preventDefault();
    if (!entryTitle.trim() || !entryContent.trim() || !token) {
      return;
    }

    try {
      setError(null);
      const data = await graphqlRequest<{ createDiaryEntry: DiaryEntry }>(
        CREATE_ENTRY_MUTATION,
        {
          date,
          title: entryTitle.trim(),
          content: entryContent.trim(),
          mood: entryMood.trim() || null
        },
        token
      );
      setEntries((prev) => [data.createDiaryEntry, ...prev]);
      setEntryTitle('');
      setEntryContent('');
      setEntryMood('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось создать запись');
    }
  }

  async function handleDeleteEntry(id: string) {
    if (!token) {
      return;
    }

    try {
      setError(null);
      await graphqlRequest<{ deleteDiaryEntry: boolean }>(DELETE_ENTRY_MUTATION, { id }, token);
      setEntries((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось удалить запись');
    }
  }

  async function handleCreateTask(e: FormEvent) {
    e.preventDefault();
    if (!taskTitle.trim() || !token) {
      return;
    }

    try {
      setError(null);
      const data = await graphqlRequest<{ createTask: Task }>(
        CREATE_TASK_MUTATION,
        {
          date,
          title: taskTitle.trim(),
          priority: taskPriority
        },
        token
      );
      setTasks((prev) => [...prev, data.createTask]);
      setTaskTitle('');
      setTaskPriority('MEDIUM');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось создать задачу');
    }
  }

  async function handleToggleTask(id: string) {
    if (!token) {
      return;
    }

    try {
      setError(null);
      const data = await graphqlRequest<{ toggleTaskStatus: Task }>(
        TOGGLE_TASK_MUTATION,
        { id },
        token
      );
      setTasks((prev) => prev.map((item) => (item.id === id ? data.toggleTaskStatus : item)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось обновить задачу');
    }
  }

  async function handleDeleteTask(id: string) {
    if (!token) {
      return;
    }

    try {
      setError(null);
      await graphqlRequest<{ deleteTask: boolean }>(DELETE_TASK_MUTATION, { id }, token);
      setTasks((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось удалить задачу');
    }
  }

  if (!token) {
    return (
      <div className="auth-wrapper">
        <div className="auth-card">
          <h1>{isRegister ? 'Регистрация' : 'Вход в дневник'}</h1>
          {error && <div className="error-box">{error}</div>}
          <form className="form-stack" onSubmit={handleAuth}>
            {isRegister && (
              <input
                type="text"
                placeholder="Имя"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            )}
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              type="password"
              placeholder="Пароль"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button type="submit">{isRegister ? 'Создать аккаунт' : 'Войти'}</button>
          </form>
          <button
            type="button"
            className="link-btn"
            onClick={() => {
              setIsRegister((prev) => !prev);
              setError(null);
            }}
          >
            {isRegister ? 'Уже есть аккаунт? Войти' : 'Нет аккаунта? Зарегистрироваться'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      <header className="topbar">
        <h1 className="topbar-title">Дневник и задачи{user ? ` — ${user.name}` : ''}</h1>
        <div className="topbar-controls">
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <button type="button" className="secondary" onClick={handleLogout}>
            Выйти
          </button>
        </div>
      </header>

      {error && <div className="error-box">{error}</div>}

      <div className="grid">
        <section className="panel">
          <h2>Записи дневника</h2>
          <form className="form-stack" onSubmit={handleCreateEntry}>
            <input
              type="text"
              placeholder="Заголовок записи"
              value={entryTitle}
              onChange={(e) => setEntryTitle(e.target.value)}
              required
            />
            <textarea
              placeholder="Что произошло за день..."
              value={entryContent}
              onChange={(e) => setEntryContent(e.target.value)}
              required
            />
            <div className="form-row">
              <input
                type="text"
                placeholder="Настроение (необязательно)"
                value={entryMood}
                onChange={(e) => setEntryMood(e.target.value)}
              />
              <button type="submit">Добавить</button>
            </div>
          </form>

          <div className="list">
            {entries.length === 0 ? (
              <div className="empty-state">За выбранную дату записей пока нет</div>
            ) : (
              entries.map((entry) => (
                <article key={entry.id} className="card">
                  <div className="card-header">
                    <h3 className="card-title">{entry.title}</h3>
                    <button
                      type="button"
                      className="danger"
                      onClick={() => handleDeleteEntry(entry.id)}
                    >
                      Удалить
                    </button>
                  </div>
                  <p className="card-content">{entry.content}</p>
                  {entry.mood && <span className="mood-badge">{entry.mood}</span>}
                </article>
              ))
            )}
          </div>
        </section>

        <section className="panel">
          <h2>Задачи на день</h2>
          <form className="form-stack" onSubmit={handleCreateTask}>
            <input
              type="text"
              placeholder="Новая задача"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              required
            />
            <div className="form-row">
              <select
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
              >
                <option value="LOW">Низкий приоритет</option>
                <option value="MEDIUM">Средний приоритет</option>
                <option value="HIGH">Высокий приоритет</option>
              </select>
              <button type="submit">Добавить</button>
            </div>
          </form>

          <div className="list">
            {tasks.length === 0 ? (
              <div className="empty-state">На этот день задач нет</div>
            ) : (
              tasks.map((task) => (
                <div key={task.id} className="task-item">
                  <div className="task-left">
                    <input
                      type="checkbox"
                      checked={task.isCompleted}
                      onChange={() => handleToggleTask(task.id)}
                    />
                    <span className={task.isCompleted ? 'task-done' : ''}>{task.title}</span>
                  </div>
                  <span className={`priority priority-${task.priority}`}>
                    {PRIORITY_LABELS[task.priority]}
                  </span>
                  <button
                    type="button"
                    className="danger"
                    onClick={() => handleDeleteTask(task.id)}
                  >
                    Удалить
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}