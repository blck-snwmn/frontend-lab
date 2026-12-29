import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { chromium, type Browser, type Page } from "playwright";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from "vitest";

// Inertia swaps pages using what the server sends back, so these tests drive
// the built client against the real Bun server instead of rendering components.

// Vitest sets NODE_ENV=test, which would select the Vite dev server branch in
// root-view.ts and a development build of React.
const env = { ...process.env, NODE_ENV: "production", PORT: "0" };

let server: ChildProcess;
let baseUrl: string;
let browser: Browser;
let page: Page;

// Resolves with the URL the server prints once it is listening.
function startServer(): Promise<string> {
  const child = spawn("bun", ["src/server.ts"], {
    env,
    stdio: ["ignore", "pipe", "inherit"],
  });
  server = child;
  return new Promise((resolve, reject) => {
    let output = "";
    child.stdout.on("data", (chunk: Buffer) => {
      output += chunk.toString();
      const url = /http:\/\/127\.0\.0\.1:\d+/.exec(output)?.[0];
      if (url) resolve(url);
    });
    child.once("error", reject);
    child.once("exit", (code) => reject(new Error(`Server exited with code ${code}`)));
  });
}

beforeAll(async () => {
  execFileSync("bun", ["run", "build:client"], { env, stdio: "inherit" });
  baseUrl = await startServer();
  browser = await chromium.launch();
}, 60_000);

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
});

afterEach(async () => {
  await page.close();
});

async function expectPage(heading: string, title: string) {
  await page.getByRole("heading", { level: 1, name: heading, exact: true }).waitFor();
  await expect.poll(() => page.title()).toBe(title);
}

// A full page load replaces <html>, so the mark survives only Inertia visits.
async function markDocument() {
  await page.evaluate(() => document.documentElement.setAttribute("data-marked", ""));
}

async function expectNoFullPageLoad() {
  expect(await page.locator("html[data-marked]").count()).toBe(1);
}

test.each([
  { path: "/", heading: "Hono + Inertia", title: "Home - Hono + Inertia", prop: /^A minimal/ },
  { path: "/about", heading: "About", title: "About - Hono + Inertia", prop: "Inertia.js" },
  { path: "/message", heading: "Message", title: "Message - Hono + Inertia", prop: "Update count" },
])("opens $path directly", async ({ path, heading, title, prop }) => {
  await page.goto(path);
  await expectPage(heading, title);
  await page.getByText(prop, { exact: true }).waitFor();
});

test("moves between pages through links without a full page load", async () => {
  await page.goto("/");
  await expectPage("Hono + Inertia", "Home - Hono + Inertia");
  await markDocument();

  const nav = page.getByRole("navigation");
  await nav.getByRole("link", { name: "About" }).click();
  await expectPage("About", "About - Hono + Inertia");
  expect(new URL(page.url()).pathname).toBe("/about");

  await nav.getByRole("link", { name: "Message" }).click();
  await expectPage("Message", "Message - Hono + Inertia");
  expect(new URL(page.url()).pathname).toBe("/message");

  await nav.getByRole("link", { name: "Home" }).click();
  await expectPage("Hono + Inertia", "Home - Hono + Inertia");
  expect(new URL(page.url()).pathname).toBe("/");

  await expectNoFullPageLoad();
});

test("shows the sent message and the new update count", async () => {
  await page.goto("/message");
  await expectPage("Message", "Message - Hono + Inertia");
  await markDocument();

  const saved = page.getByRole("region", { name: "Saved message" });
  const count = saved.locator("dl > div", { hasText: "Update count" }).locator("dd");
  // The server keeps the count in memory, so compare with the value on screen.
  const before = Number(await count.textContent());

  await page.getByRole("textbox", { name: "New message" }).fill("Hello from the test");
  await page.getByRole("button", { name: "Update message" }).click();

  await saved.getByText("Hello from the test", { exact: true }).waitFor();
  expect(Number(await count.textContent())).toBe(before + 1);
  expect(new URL(page.url()).pathname).toBe("/message");
  await expectNoFullPageLoad();
});
