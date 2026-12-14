import { createDemoTodoApi, createDemoUserApi } from "./api";
import { AsyncValue } from "./demos/AsyncValue";
import { DiagnosticsDemo } from "./demos/DiagnosticsDemo";
import { ResourceReplacement } from "./demos/ResourceReplacement";

const userApi = createDemoUserApi();
const todoApi = createDemoTodoApi();

export function App() {
  return (
    <main class="mx-auto max-w-2xl space-y-4 p-6">
      <h1 class="text-2xl font-bold">Solid 2.0 Lab</h1>
      <AsyncValue api={userApi} />
      <ResourceReplacement api={todoApi} />
      <DiagnosticsDemo />
    </main>
  );
}
