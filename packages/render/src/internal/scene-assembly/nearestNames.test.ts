import assert from "node:assert/strict";
import { test } from "vitest";

import { nearestNames } from "./nearestNames";

test("nearestNames puts the fewest edits first and compares the last step of a path by itself", (): void => {
  const names: string[] = ["box", "box/lid", "box/hinge", "box/lid/label"];
  assert.deepEqual(nearestNames("lidd", names, 1), ["box/lid"]);
  assert.deepEqual(nearestNames("box/hing", names, 2)[0], "box/hinge");
  assert.deepEqual(nearestNames("anything", []), []);
});
