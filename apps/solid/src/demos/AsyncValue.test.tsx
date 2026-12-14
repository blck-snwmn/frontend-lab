import { fireEvent, waitFor, within } from "@testing-library/dom";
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
    const view = within(mount(() => <AsyncValue api={api} />));

    expect((await view.findByTestId("user-loading")).textContent).toBe("読み込み中…");

    respond(1);

    await waitFor(() => expect(view.getByTestId("user-name").textContent).toBe("ユーザー 1"));
    expect(view.getByTestId("user-status").textContent).toBe("最新");
    expect(view.queryByTestId("user-loading")).toBeNull();
  });

  it("ID を変えると前の値を出したまま更新中になり、届くと切り替わる", async () => {
    const { api, requests, respond } = controlledUserApi();
    const view = within(mount(() => <AsyncValue api={api} />));
    respond(1);
    await waitFor(() => expect(view.getByTestId("user-name").textContent).toBe("ユーザー 1"));

    fireEvent.click(view.getByRole("button", { name: "次のユーザー" }));

    await waitFor(() => expect(view.getByTestId("user-status").textContent).toBe("更新中…"));
    expect(view.getByTestId("requested-id").textContent).toBe("要求中の ID: 2");
    expect(view.getByTestId("user-name").textContent).toBe("ユーザー 1");
    expect(view.queryByTestId("user-loading")).toBeNull();
    expect(requests.has(2)).toBe(true);

    respond(2);

    await waitFor(() => expect(view.getByTestId("user-name").textContent).toBe("ユーザー 2"));
    expect(view.getByTestId("user-status").textContent).toBe("最新");
  });
});
