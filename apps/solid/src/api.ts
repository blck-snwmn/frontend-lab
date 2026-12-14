export type User = { id: number; name: string };
export type Todo = { id: number; text: string; saving?: boolean };

export type UserApi = {
  getUser(id: number): Promise<User>;
};

export type TodoApi = {
  list(): Promise<Todo[]>;
  add(text: string): Promise<Todo>;
};

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// 画面で動かすときの擬似サーバー。テストでは差し替える。
export function createDemoUserApi(delayMs = 600): UserApi {
  return {
    async getUser(id) {
      await wait(delayMs);
      return { id, name: `ユーザー ${id}` };
    },
  };
}

export function createDemoTodoApi(delayMs = 600): TodoApi {
  const todos: Todo[] = [
    { id: 1, text: "Solid 2.0 の移行ガイドを読む" },
    { id: 2, text: "apps/solid を作る" },
  ];
  let nextId = 3;
  return {
    async list() {
      await wait(delayMs);
      return todos.map((todo) => ({ ...todo }));
    },
    async add(text) {
      await wait(delayMs);
      const todo = { id: nextId++, text };
      todos.push(todo);
      return { ...todo };
    },
  };
}
