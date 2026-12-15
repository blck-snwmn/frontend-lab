import { describe, expect, it } from "vitest";
import type { Locator } from "vitest/browser";
import type { Todo, TodoApi } from "../api";
import { type Deferred, deferred, mount } from "../test/helpers";
import { ResourceReplacement } from "./ResourceReplacement";

function controlledTodoApi() {
  const listRequests: Deferred<Todo[]>[] = [];
  const addRequests: Deferred<Todo>[] = [];
  const api: TodoApi = {
    list() {
      const request = deferred<Todo[]>();
      listRequests.push(request);
      return request.promise;
    },
    add() {
      const request = deferred<Todo>();
      addRequests.push(request);
      return request.promise;
    },
  };
  return { api, listRequests, addRequests };
}

const itemTexts = (view: Locator) => () =>
  view
    .getByTestId("todo-list")
    .getByRole("listitem")
    .elements()
    .map((item) => item.textContent);

describe("ResourceReplacement", () => {
  it("一覧が届くまで fallback を出し、届いたら一覧を出す", async () => {
    const { api, listRequests } = controlledTodoApi();
    const view = mount(() => <ResourceReplacement api={api} />);

    await expect.element(view.getByTestId("todos-loading")).toHaveTextContent("読み込み中…");

    listRequests[0]?.resolve([{ id: 1, text: "牛乳を買う" }]);

    await expect.poll(itemTexts(view)).toEqual(["牛乳を買う"]);
    await expect.element(view.getByTestId("todos-loading")).not.toBeInTheDocument();
  });

  it("追加はすぐ画面に出て、保存後の再取得でサーバーの一覧に置き換わる", async () => {
    const { api, listRequests, addRequests } = controlledTodoApi();
    const view = mount(() => <ResourceReplacement api={api} />);
    listRequests[0]?.resolve([{ id: 1, text: "牛乳を買う" }]);
    await expect.poll(itemTexts(view)).toEqual(["牛乳を買う"]);

    await view.getByLabelText("やること").fill("卵を買う");
    await view.getByRole("button", { name: "追加" }).click();

    await expect.poll(itemTexts(view)).toEqual(["牛乳を買う", "卵を買う（保存中）"]);
    expect(addRequests).toHaveLength(1);

    addRequests[0]?.resolve({ id: 2, text: "卵を買う" });
    await expect.poll(() => listRequests.length).toBe(2);
    listRequests[1]?.resolve([
      { id: 1, text: "牛乳を買う" },
      { id: 2, text: "卵を買う" },
    ]);

    await expect.poll(itemTexts(view)).toEqual(["牛乳を買う", "卵を買う"]);
  });

  it("再読み込みでサーバー側の変化を取り込む", async () => {
    const { api, listRequests } = controlledTodoApi();
    const view = mount(() => <ResourceReplacement api={api} />);
    listRequests[0]?.resolve([{ id: 1, text: "牛乳を買う" }]);
    await expect.poll(itemTexts(view)).toEqual(["牛乳を買う"]);

    await view.getByRole("button", { name: "再読み込み" }).click();

    await expect.poll(() => listRequests.length).toBe(2);
    listRequests[1]?.resolve([
      { id: 1, text: "牛乳を買う" },
      { id: 3, text: "パンを買う" },
    ]);

    await expect.poll(itemTexts(view)).toEqual(["牛乳を買う", "パンを買う"]);
  });
});
