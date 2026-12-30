import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { stripVTControlCharacters } from "node:util";
import { chromium, type Browser, type Page } from "playwright";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from "vitest";

// The pages are rendered on the server and then taken over by the client, so
// these tests open the production build through `vite preview`.
//
// They only read: the app saves to notes-data.json and kanban-data.json, which
// are tracked by git, so nothing here adds or changes a note or a task.

let server: ChildProcess;
let baseUrl: string;
let browser: Browser;
let page: Page;
let errors: string[];

// Resolves with the URL the server prints once it is listening.
function startServer(): Promise<string> {
  // Port 0 lets the system pick a free port.
  const child = spawn("bun", ["--bun", "vite", "preview", "--host", "127.0.0.1", "--port", "0"], {
    stdio: ["ignore", "pipe", "inherit"],
  });
  server = child;
  return new Promise((resolve, reject) => {
    let output = "";
    child.stdout.on("data", (chunk: Buffer) => {
      output += chunk.toString();
      // Vite prints the port in bold when colors are on, as they are in CI.
      const url = /http:\/\/127\.0\.0\.1:\d+/.exec(stripVTControlCharacters(output))?.[0];
      if (url) resolve(url);
    });
    child.once("error", reject);
    child.once("exit", (code) => reject(new Error(`Server exited with code ${code}`)));
  });
}

beforeAll(async () => {
  execFileSync("bun", ["run", "build"], { stdio: "inherit" });
  baseUrl = await startServer();
  browser = await chromium.launch();
}, 180_000);

afterAll(async () => {
  await browser?.close();
  if (server?.exitCode === null) {
    server.kill();
    await once(server, "exit");
  }
});

beforeEach(async () => {
  page = await browser.newPage({ baseURL: baseUrl });
  // Below Vitest's 5 s limit, so a failure names the locator that was missing.
  page.setDefaultTimeout(3_000);
  errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
});

afterEach(async () => {
  await page.close();
  expect(errors).toEqual([]);
});

async function expectHeading(name: string) {
  await page.getByRole("heading", { level: 1, name, exact: true }).waitFor();
}

// The menu button only works once the client has taken over the page, so
// this also waits for that.
async function openMenu() {
  const menu = page.getByRole("complementary");
  await expect
    .poll(async () => {
      await page.getByRole("button", { name: "Open menu" }).click();
      return menu.getAttribute("class");
    })
    .toContain("translate-x-0");
  return menu;
}

// A full page load replaces <html>, so the mark survives only client-side moves.
async function markDocument() {
  await page.evaluate(() => document.documentElement.setAttribute("data-marked", ""));
}

async function expectNoFullPageLoad() {
  expect(await page.locator("html[data-marked]").count()).toBe(1);
}

test("opens the top page directly", async () => {
  await page.goto("/");
  await expectHeading("Welcome");
  expect(await page.title()).toBe("Frontend Lab");
  await page.getByRole("link", { name: "Kanban Manage tasks with columns" }).waitFor();
  await page.getByRole("link", { name: "Notes Create and organize notes" }).waitFor();
});

test("opens the Kanban page directly", async () => {
  await page.goto("/kanban");
  await expectHeading("Kanban Board");
  for (const column of ["Todo", "In Progress", "Done"]) {
    await page.getByRole("heading", { level: 2, name: column, exact: true }).waitFor();
  }
});

test("opens the Notes page directly", async () => {
  await page.goto("/notes");
  await expectHeading("Notes");
  await page.getByPlaceholder("New note title...").waitFor();
  await page.getByPlaceholder("Search notes...").waitFor();
});

test("applies the stylesheet", async () => {
  await page.goto("/");
  await expectHeading("Welcome");
  const style = await page
    .getByRole("heading", { level: 1, name: "Welcome" })
    .evaluate((element) => {
      const { color, fontSize, fontWeight } = getComputedStyle(element);
      return { color, fontSize, fontWeight };
    });
  // Tailwind utilities: text-3xl font-bold text-white.
  expect(style).toEqual({ color: "rgb(255, 255, 255)", fontSize: "30px", fontWeight: "700" });
});

test("moves between pages through links without a full page load", async () => {
  await page.goto("/");
  await expectHeading("Welcome");
  let menu = await openMenu();
  await markDocument();
  await menu.getByRole("button", { name: "Close menu" }).click();

  await page.getByRole("link", { name: "Kanban Manage tasks with columns" }).click();
  await expectHeading("Kanban Board");
  expect(new URL(page.url()).pathname).toBe("/kanban");

  menu = await openMenu();
  await menu.getByRole("link", { name: "Notes" }).click();
  await expectHeading("Notes");
  expect(new URL(page.url()).pathname).toBe("/notes");

  await page.getByRole("link", { name: "Frontend Lab" }).click();
  await expectHeading("Welcome");
  expect(new URL(page.url()).pathname).toBe("/");

  await expectNoFullPageLoad();
});
