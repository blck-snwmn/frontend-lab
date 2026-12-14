import { fireEvent, waitFor, within } from "@testing-library/dom";
import { describe, expect, it } from "vitest";
import { mount } from "../test/helpers";
import { DiagnosticsDemo } from "./DiagnosticsDemo";

describe("DiagnosticsDemo", () => {
  it("テストでは開発ビルドが使われ、診断を購読している", async () => {
    const view = within(mount(() => <DiagnosticsDemo />));

    expect((await view.findByTestId("diagnostics-mode")).textContent).toBe(
      "診断を購読中（開発ビルド）",
    );
    expect(view.getByTestId("diagnostics-list").textContent).toBe("診断はまだありません");
  });

  it("分割代入した部品を出すと STRICT_READ_UNTRACKED が画面に出る", async () => {
    const view = within(mount(() => <DiagnosticsDemo />));
    await view.findByTestId("live-greeting");

    fireEvent.click(view.getByRole("button", { name: "分割代入した部品を出す" }));

    await waitFor(() =>
      expect(view.getByTestId("diagnostics-list").textContent).toContain("STRICT_READ_UNTRACKED"),
    );
  });

  it("分割代入した部品は名前の変更に追従しない", async () => {
    const view = within(mount(() => <DiagnosticsDemo />));
    fireEvent.click(await view.findByRole("button", { name: "分割代入した部品を出す" }));
    await waitFor(() =>
      expect(view.getByTestId("frozen-greeting").textContent).toBe("こんにちは、Solid"),
    );

    fireEvent.click(view.getByRole("button", { name: "名前を切り替える" }));

    await waitFor(() =>
      expect(view.getByTestId("live-greeting").textContent).toBe("こんにちは、Signals"),
    );
    expect(view.getByTestId("frozen-greeting").textContent).toBe("こんにちは、Solid");
  });
});
