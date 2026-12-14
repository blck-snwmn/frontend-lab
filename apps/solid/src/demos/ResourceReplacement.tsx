import { For, Loading, action, createOptimisticStore, refresh } from "solid-js";
import type { Todo, TodoApi } from "../api";

// (b) 1.x の createResource の代わり:
// 読み込み = 非同期の派生ストア、refetch = refresh()、mutate = action() の中の楽観的な書き込み。
export function ResourceReplacement(props: { api: TodoApi }) {
  const [todos, setOptimisticTodos] = createOptimisticStore<Todo[]>(() => props.api.list(), []);

  const addTodo = action(function* (text: string) {
    setOptimisticTodos((draft) => {
      draft.push({ id: -1, text, saving: true });
    });
    yield props.api.add(text);
    void refresh(todos);
  });

  return (
    <section class="space-y-2 rounded-lg border border-slate-300 p-4">
      <h2 class="text-lg font-semibold">createResource の代わり</h2>
      <p class="text-sm text-slate-600">
        一覧は非同期の派生ストア、追加は action と楽観的な書き込み、再取得は refresh()。
      </p>
      <Loading fallback={<p data-testid="todos-loading">読み込み中…</p>}>
        <ul data-testid="todo-list" class="list-disc pl-6">
          <For each={todos}>
            {(todo) => (
              <li>
                {todo.text}
                {todo.saving ? "（保存中）" : ""}
              </li>
            )}
          </For>
        </ul>
        <form
          class="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const text = new FormData(form).get("text");
            if (typeof text !== "string" || text.trim() === "") return;
            form.reset();
            void addTodo(text.trim());
          }}
        >
          <label class="flex gap-2">
            やること
            <input name="text" class="rounded border border-slate-300 px-2" />
          </label>
          <button type="submit" class="rounded bg-slate-800 px-3 py-1 text-white">
            追加
          </button>
        </form>
        <button
          type="button"
          class="rounded border border-slate-800 px-3 py-1"
          onClick={() => void refresh(todos)}
        >
          再読み込み
        </button>
      </Loading>
    </section>
  );
}
