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
  root.id = "app";
  document.body.append(root);
  await import("./main.ts");
});

afterEach(() => {
  expect(errors).toEqual([]);
});

test("shows the page", async () => {
  await expect.element(page.getByRole("heading", { level: 1, name: "Ripple Demo" })).toBeVisible();
  await expect.element(page.getByText("TypeScript-first UI Framework")).toBeVisible();
  await expect.element(page.getByText("Count: 0")).toBeVisible();
});

test("applies the stylesheet", async () => {
  const heading = page.getByRole("heading", { level: 1, name: "Ripple Demo" });
  await expect.element(heading).toBeVisible();
  // From src/index.css itself.
  expect(getComputedStyle(document.body).backgroundColor).toBe("rgb(10, 10, 10)");
  // From Tailwind's base styles, which reset the browser's heading styles.
  const style = getComputedStyle(heading.element());
  expect(style.fontSize).toBe(getComputedStyle(document.body).fontSize);
  expect(style.marginTop).toBe("0px");
});

test("counts up with + and goes back to 0 with Reset", async () => {
  const plus = page.getByRole("button", { name: "+", exact: true });
  await userEvent.click(plus);
  await expect.element(page.getByText("Count: 1")).toBeVisible();
  await userEvent.click(plus);
  await expect.element(page.getByText("Count: 2")).toBeVisible();

  await userEvent.click(page.getByRole("button", { name: "Reset" }));
  await expect.element(page.getByText("Count: 0")).toBeVisible();
});
