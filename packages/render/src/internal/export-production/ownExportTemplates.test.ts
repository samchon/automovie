import assert from "node:assert/strict";
import { test } from "vitest";

import { ownExportTemplates } from "./ownExportTemplates";

test("retains cleanup failures and attempts every acquired template and generation once", () => {
  const first = new Error("first template");
  const last = new Error("generation");
  const log: string[] = [];
  const templates = new Map<string, { dispose(force?: boolean): void }>();
  const release = ownExportTemplates({
    release() {
      log.push("generation");
      throw last;
    },
  }, templates.values());
  templates.set("a", { dispose(force) {
    log.push("a " + String(force));
    throw first;
  } });
  templates.set("b", { dispose(force) {
    log.push("b " + String(force));
  } });
  for (let i = 0; i < 2; ++i)
    assert.throws(release, (error: unknown) => {
      assert.ok(error instanceof AggregateError);
      assert.deepEqual(error.errors, [first, last]);
      return true;
    });
  assert.deepEqual(log, ["a true", "b true", "generation"]);
});
