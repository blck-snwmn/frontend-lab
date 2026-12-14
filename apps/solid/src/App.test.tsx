import { waitFor, within } from "@testing-library/dom";
import { describe, expect, it } from "vitest";
import { App } from "./App";
import { mount } from "./test/helpers";

describe("App", () => {
  it("3つの画面を並べ、擬似サーバーの値が届く", async () => {
    const view = within(mount(() => <App />));

    expect(view.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "非同期の値をそのまま扱う",
      "createResource の代わり",
      "開発時の診断表示",
    ]);
    await waitFor(() => expect(view.getByTestId("user-name").textContent).toBe("ユーザー 1"), {
      timeout: 3000,
    });
    await waitFor(
      () =>
        expect(view.getByTestId("todo-list").textContent).toContain("Solid 2.0 の移行ガイドを読む"),
      { timeout: 3000 },
    );
  });
});
