import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { intersect } from "./intersect";

const TURN: number = 2 * Math.PI;
const same = (a: readonly (readonly [number, number])[], b: readonly (readonly [number, number])[]): boolean =>
  a.length === b.length && a.every(([l, h], i) => nclose(l, b[i]![0], 1e-12) && nclose(h, b[i]![1], 1e-12));

test("intersects each admitted interval with the window about the centre", () => {
  assert.deepEqual(intersect([[-1, 1]], 0.5, 0.25), [[0.25, 0.75]]);
});

test("meets the window again a whole turn away, once per turn the interval spans", () => {
  // [-1, 2pi + 1] holds the window [-0.25, 0.25] at turns 0 and 1.
  assert.ok(same(intersect([[-1, TURN + 1]], 0, 0.25), [[-0.25, 0.25], [TURN - 0.25, TURN + 0.25]]));
});

test("drops an interval the window never meets", () => {
  assert.deepEqual(intersect([[1, 2]], 0, 0.25), []);
});
