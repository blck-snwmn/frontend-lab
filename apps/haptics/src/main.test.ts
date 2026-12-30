import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

// The tests load the real entry point, so a broken stylesheet or a failing
// first render shows up here the same way it would in the browser.

const errors: unknown[] = [];

beforeAll(async () => {
  window.addEventListener("error", (event) => errors.push(event.error ?? event.message));
  window.addEventListener("unhandledrejection", (event) => errors.push(event.reason));
  vi.spyOn(console, "error").mockImplementation((...args) => errors.push(args));

  const root = document.createElement("div");
  root.id = "root";
  document.body.append(root);
  await import("./main.tsx");
});

afterEach(() => {
  expect(errors).toEqual([]);
});

test("shows the page", async () => {
  await expect.element(page.getByRole("heading", { level: 1, name: "Haptics Demo" })).toBeVisible();
  await expect.element(page.getByRole("heading", { name: "Vibration Patterns" })).toBeVisible();
  await expect.element(page.getByRole("heading", { name: "Interactive UI" })).toBeVisible();
});

test("applies the stylesheet", async () => {
  const heading = page.getByRole("heading", { level: 1, name: "Haptics Demo" });
  await expect.element(heading).toBeVisible();
  // From src/index.css itself.
  expect(getComputedStyle(document.body).backgroundColor).toBe("rgb(10, 10, 10)");
  // From Tailwind utilities (text-4xl font-bold) generated for App.tsx.
  const style = getComputedStyle(heading.element());
  expect(style.fontSize).toBe("36px");
  expect(style.fontWeight).toBe("700");
});

test("turns the toggle on", async () => {
  const toggle = page.getByRole("switch");
  await expect.element(toggle).toHaveAttribute("aria-checked", "false");
  await expect.element(page.getByText("OFF — single pulse")).toBeVisible();

  await userEvent.click(toggle);

  await expect.element(toggle).toHaveAttribute("aria-checked", "true");
  await expect.element(page.getByText("ON — double pulse")).toBeVisible();
});
