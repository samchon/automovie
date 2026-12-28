import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { statelessMotion } from "./statelessMotion";

test("statelessMotion answers without opening a compiler session", (): void => {
  // Old code constructed `new AutoMovieCompiler({ capacity: 0 }).motion` (an unfrozen
  // AutoMovieCompilerMotion class instance on every call); sessionless delegation returns
  // the frozen declaration-free motion family directly.
  const first = statelessMotion();
  const second = statelessMotion();
  assert.equal(Object.isFrozen(first), true);
  assert.strictEqual(Object.getPrototypeOf(first), Object.prototype);
  assert.strictEqual(
    first.audit.inspection.continuity,
    second.audit.inspection.continuity,
  );
  assert.strictEqual(
    first.audit.inspection.scene,
    AutoMovieCompiler.statelessMotion().audit.inspection.scene,
  );
  assert.ok(first.physics !== null && typeof first.physics === "object");
});
