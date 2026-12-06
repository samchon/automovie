import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import type { IRouteLeg } from "./IRouteLeg";
import { splitRoute } from "./splitRoute";

function p(x: number, z: number, y: number = 0): IAutoMovieVector3 {
  return { x, y, z };
}

const ORIGIN: IAutoMovieVector3 = p(0, 0);

test("keeps a route that never doubles back as one leg through its corners", () => {
  const legs: IRouteLeg[] = splitRoute(ORIGIN, [p(0, 2), p(1, 3), p(3, 3)]);
  assert.deepEqual(legs, [{ to: p(3, 3), via: [p(0, 2), p(1, 3)] }]);
});

test("ends a leg where the route turns back past square", () => {
  // Out along +Z, then back toward -Z: the turn at (0, 2) reverses the
  // direction (a negative dot product), so the walk stops there first.
  const legs: IRouteLeg[] = splitRoute(ORIGIN, [p(0, 1), p(0, 2), p(0.5, 1), p(0.5, 0)]);
  assert.deepEqual(legs, [
    { to: p(0, 2), via: [p(0, 1)] },
    { to: p(0.5, 0), via: [p(0.5, 1)] },
  ]);
});

test("turns square without splitting", () => {
  const legs: IRouteLeg[] = splitRoute(ORIGIN, [p(0, 1), p(1, 1)]);
  assert.deepEqual(legs, [{ to: p(1, 1), via: [p(0, 1)] }]);
});

test("drops points standing on the one before, whatever their height", () => {
  const legs: IRouteLeg[] = splitRoute(ORIGIN, [p(0, 0, 0.2), p(0, 1), p(0, 1, 0.3), p(0, 2)]);
  assert.deepEqual(legs, [{ to: p(0, 2), via: [p(0, 1)] }]);
  assert.deepEqual(splitRoute(ORIGIN, [p(0, 0), p(0, 0, 1)]), []);
  assert.deepEqual(splitRoute(ORIGIN, []), []);
});
