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
  await expect.element(page.getByText("User Information")).toBeVisible();
  await expect.element(page.getByText("Observability Plus is replacing Monitoring")).toBeVisible();
  await expect.element(page.getByRole("button", { name: "Show Dialog" })).toBeVisible();
  await expect.element(page.getByRole("textbox", { name: "Name" })).toBeVisible();
});

test("applies the stylesheet", async () => {
  const submit = page.getByRole("button", { name: "Submit" });
  await expect.element(submit).toBeVisible();
  // The theme font set in src/index.css.
  expect(getComputedStyle(document.body).fontFamily).toContain("Inter Variable");
  // bg-primary: a Tailwind utility that reads a theme color from src/index.css.
  // Without either of them the button has no background.
  expect(getComputedStyle(submit.element()).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
  // sr-only keeps the menu button's label out of sight.
  const label = page.getByText("More options").element();
  expect(getComputedStyle(label).position).toBe("absolute");
  expect(getComputedStyle(label).width).toBe("1px");
});

test("opens and closes the dialog", async () => {
  await userEvent.click(page.getByRole("button", { name: "Show Dialog" }));
  const dialog = page.getByRole("alertdialog", { name: "Allow accessory to connect?" });
  await expect.element(dialog).toBeVisible();
  await expect
    .element(dialog.getByText("Do you want to allow the USB accessory to connect to this device?"))
    .toBeVisible();
  expect(getComputedStyle(dialog.element()).position).toBe("fixed");

  await userEvent.click(dialog.getByRole("button", { name: "Don't allow" }));
  await expect.element(dialog).not.toBeInTheDocument();
});

test("opens the menu and a submenu", async () => {
  await userEvent.click(page.getByRole("button", { name: "More options" }));
  await expect.element(page.getByRole("menuitem", { name: /^New File/ })).toBeVisible();
  await expect.element(page.getByRole("menuitemcheckbox", { name: "Show Sidebar" })).toBeVisible();

  await userEvent.click(page.getByRole("menuitem", { name: "Open Recent" }));
  await expect.element(page.getByRole("menuitem", { name: "Project Alpha" })).toBeVisible();

  await userEvent.keyboard("{Escape}");
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("menu")).not.toBeInTheDocument();
});

test("opens the select and picks an option", async () => {
  const role = page.getByRole("combobox", { name: "Role" });
  await userEvent.click(role);
  await expect.element(page.getByRole("option", { name: "Designer" })).toBeVisible();

  await userEvent.click(page.getByRole("option", { name: "Designer" }));
  await expect.element(page.getByRole("listbox")).not.toBeInTheDocument();
  await expect.poll(() => role.element().textContent).toContain("Designer");
});
