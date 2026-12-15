import { describe, expect, it } from "vitest";
import { App } from "./App";
import { mount } from "./test/helpers";

describe("App", () => {
  it("3つの画面が実ブラウザで表示され、擬似サーバーの値が届く", async () => {
    const view = mount(() => <App />);

    for (const title of [
      "非同期の値をそのまま扱う",
      "createResource の代わり",
      "開発時の診断表示",
    ]) {
      await expect.element(view.getByRole("heading", { level: 2, name: title })).toBeVisible();
    }
    await expect
      .element(view.getByTestId("user-name"), { timeout: 3000 })
      .toHaveTextContent("ユーザー 1");
    await expect
      .element(view.getByTestId("todo-list"), { timeout: 3000 })
      .toMatchTextContent("Solid 2.0 の移行ガイドを読む");
  });
});
