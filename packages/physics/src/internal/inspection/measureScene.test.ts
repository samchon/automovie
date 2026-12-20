import type { IAutoMovieSceneCollision as Scene } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { measureScene } from "./measureScene";

const zero = { x: 0, y: 0, z: 0 };

function part(id: string, x: number): Scene.IPart {
  const pose = { position: zero, rotation: { ...zero, w: 1 } };
  return { id, geometry: { kind: "shape", basis: "displayed", collider: {
    body: id, bone: "root", pose: { ...pose, position: { ...zero, x } },
    shape: { kind: "sphere", radius: 1, transform: pose, material: "rigid", id },
  } } };
}

test("budgeted comparisons and ordered witnesses are independent of declaration order", () => {
  const parts = [part("z", 1), part("b", 0.5), part("a", 0)];
  const request = { seconds: 2, parts, maxComparisons: 3, allowances: [
    { first: "b", second: "a", startSeconds: 0, endSeconds: 2, endInclusive: true, maxPenetration: 1.5 },
  ] };
  const result = measureScene(request);
  assert.ok(result.budgetExhausted);
  assert.deepEqual(result.findings.map(({ first, second, status }) => [first, second, status]),
    [["a", "b", "permitted"]]);
  assert.deepEqual(measureScene({ ...request, parts: [...parts].reverse() }).compared, result.compared);
  const complete = measureScene({ ...request, maxComparisons: 9 });
  assert.deepEqual(complete.findings.map(({ first, second }) => [first, second]),
    [["a", "b"], ["a", "z"], ["b", "z"]]);
  assert.ok(!complete.budgetExhausted);
});
