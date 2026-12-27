import assert from "node:assert/strict";
import { test } from "vitest";

import { sizeStage } from "./sizeStage";

test("a still canvas resizes once per new extent or pixel ratio", () => {
  const canvas = { clientWidth: 320, clientHeight: 200, width: 320, height: 200 };
  assert.equal(sizeStage(canvas, 1), false);
  canvas.clientWidth = 195;
  assert.equal(sizeStage(canvas, 1), true);
  assert.equal(sizeStage(canvas, 1), false);
  assert.equal(sizeStage(canvas, 1.5), true);
  assert.deepEqual([canvas.width, canvas.height], [293, 300]);
  assert.equal(sizeStage(canvas, 1.5), false);
});
