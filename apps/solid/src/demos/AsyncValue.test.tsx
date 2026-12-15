import { describe, expect, it } from "vitest";
import type { User, UserApi } from "../api";
import { type Deferred, deferred, mount } from "../test/helpers";
import { AsyncValue } from "./AsyncValue";

function controlledUserApi() {
  const requests = new Map<number, Deferred<User>>();
  const api: UserApi = {
    getUser(id) {
      const request = deferred<User>();
      requests.set(id, request);
      return request.promise;
    },
  };
  const respond = (id: number) => requests.get(id)?.resolve({ id, name: `ユーザー ${id}` });
  return { api, requests, respond };
}

describe("AsyncValue", () => {
  it("初回は Loading の fallback を出し、値が届いたら名前を出す", async () => {
    const { api, respond } = controlledUserApi();
    const view = mount(() => <AsyncValue api={api} />);

    await expect.element(view.getByTestId("user-loading")).toHaveTextContent("読み込み中…");

    respond(1);

    await expect.element(view.getByTestId("user-name")).toHaveTextContent("ユーザー 1");
    await expect.element(view.getByTestId("user-status")).toHaveTextContent("最新");
    await expect.element(view.getByTestId("user-loading")).not.toBeInTheDocument();
  });

  it("ID を変えると前の値を出したまま更新中になり、届くと切り替わる", async () => {
    const { api, requests, respond } = controlledUserApi();
    const view = mount(() => <AsyncValue api={api} />);
    respond(1);
    await expect.element(view.getByTestId("user-name")).toHaveTextContent("ユーザー 1");

    await view.getByRole("button", { name: "次のユーザー" }).click();

    await expect.element(view.getByTestId("user-status")).toHaveTextContent("更新中…");
    await expect.element(view.getByTestId("requested-id")).toHaveTextContent("要求中の ID: 2");
    await expect.element(view.getByTestId("user-name")).toHaveTextContent("ユーザー 1");
    await expect.element(view.getByTestId("user-loading")).not.toBeInTheDocument();
    expect(requests.has(2)).toBe(true);

    respond(2);

    await expect.element(view.getByTestId("user-name")).toHaveTextContent("ユーザー 2");
    await expect.element(view.getByTestId("user-status")).toHaveTextContent("最新");
  });
});
