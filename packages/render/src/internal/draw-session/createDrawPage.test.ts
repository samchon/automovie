import assert from "node:assert/strict";
import { test } from "vitest";

import { createDrawPage } from "./createDrawPage";

test("hiding a draw page waits for the last result and refuses new work", async () => {
  let disposed = 0;
  const page = createDrawPage(async () => "film", () => { ++disposed; });
  let enter!: () => void;
  const entered = new Promise<void>((resolve) => { enter = resolve; });
  let finish!: (pixels: string) => void;
  const result = new Promise<string>((resolve) => { finish = resolve; });
  const pending = page.use(async (name) => {
    assert.equal(name, "film");
    enter();
    return result;
  });
  await entered;
  await page.use(async (name) => name);
  page.close();
  await assert.rejects(page.use(async (name) => name), /closed/u);
  assert.equal(disposed, 0);
  finish("pixels");
  assert.equal(await pending, "pixels");
  page.close();
  assert.equal(disposed, 1);
});

test("the call error precedes a failure to release the page", async () => {
  const page = createDrawPage(async () => 1, () => { throw new Error("dispose"); });
  await assert.rejects(page.use(async () => {
    page.close();
    throw new Error("draw");
  }), (error: unknown) => {
    assert.ok(error instanceof AggregateError);
    assert.deepEqual(error.errors.map(String), ["Error: draw", "Error: dispose"]);
    return true;
  });
});
