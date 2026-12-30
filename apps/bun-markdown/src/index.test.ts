import { spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { chromium, type Browser, type Page } from "playwright";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from "vitest";

// Bun.markdown only exists in Bun, so these tests start the real server and
// read the page it sends in a browser.

let server: ChildProcess;
let baseUrl: string;
let browser: Browser;
let page: Page;
let errors: string[];

// Resolves with the URL the server prints once it is listening.
function startServer(): Promise<string> {
  const child = spawn("bun", ["src/index.tsx"], {
    env: { ...process.env, PORT: "0" },
    stdio: ["ignore", "pipe", "inherit"],
  });
  server = child;
  return new Promise((resolve, reject) => {
    let output = "";
    child.stdout.on("data", (chunk: Buffer) => {
      output += chunk.toString();
      const url = /http:\/\/localhost:\d+/.exec(output)?.[0];
      if (url) resolve(url);
    });
    child.once("error", reject);
    child.once("exit", (code) => reject(new Error(`Server exited with code ${code}`)));
  });
}

beforeAll(async () => {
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
  errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  // The server has no favicon, and the browser reports that 404 as an error.
  await page.route("**/favicon.ico", (route) => route.fulfill({ status: 204 }));
  await page.goto("/");
});

afterEach(async () => {
  await page.close();
  expect(errors).toEqual([]);
});

test("prints the port it is listening on", () => {
  expect(new URL(baseUrl).port).not.toBe("0");
});

test("shows the page around the Markdown", async () => {
  await page.getByRole("heading", { level: 1, name: "Markdown to React" }).waitFor();
  await page.getByText(/^Rendered at /).waitFor();
  expect(await page.title()).toBe("bun-markdown");
});

test("renders the Markdown headings, table and code", async () => {
  const markdown = page.locator("article.markdown");
  await markdown.getByRole("heading", { level: 1, name: "Bun Markdown + React" }).waitFor();
  await markdown.getByRole("heading", { level: 2, name: "What this shows" }).waitFor();

  const table = markdown.getByRole("table");
  await table.getByRole("columnheader", { name: "Feature" }).waitFor();
  await table.getByRole("columnheader", { name: "Status" }).waitFor();
  await table.getByRole("row", { name: "GFM OK" }).waitFor();
  await table.getByRole("row", { name: "React output OK" }).waitFor();

  const code = markdown.locator("pre");
  await code.waitFor();
  expect(await code.textContent()).toContain("const node = Bun.markdown.react(markdown);");
  // Raw Markdown must not leak into the page.
  expect(await markdown.textContent()).not.toContain("```");
  expect(await markdown.textContent()).not.toContain("| Feature");
});

test("applies the stylesheet", async () => {
  const backgroundColor = (selector: string) =>
    page.locator(selector).evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(await backgroundColor("body")).toBe("rgb(10, 10, 10)");
  expect(await backgroundColor("article.markdown pre")).not.toBe("rgba(0, 0, 0, 0)");
});
