import type { IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { COLLISION_DEEPEST } from "./COLLISION_DEEPEST";
import type { IDeepestPoint } from "./IDeepestPoint";
import { convexDeepest } from "./convexDeepest";

// Separation (x - 1)^2 - 1/4 is convex along x; a segment's bound is its least value.
function separation(point: IAutoMovieVector3): number {
  return (point.x - 1) ** 2 - 0.25;
}
function distance(from: IAutoMovieVector3, to: IAutoMovieVector3): number {
  const low: number = Math.min(from.x, to.x);
  const high: number = Math.max(from.x, to.x);
  return low <= 1 && 1 <= high ? -0.25 : Math.min(separation(from), separation(to));
}

test("finds the deepest point of a segment whose bound is below the limit", () => {
  const deepest: IDeepestPoint | null = convexDeepest(distance, new THREE.Vector3(0, 2, 0), new THREE.Vector3(3, 2, 0), 0);
  assert.ok(deepest !== null);
  assert.ok(Math.abs(deepest.point.x - 1) <= COLLISION_DEEPEST);
  assert.equal(deepest.point.y, 2);
  assert.equal(deepest.separation, separation(deepest.point));
  assert.ok(deepest.separation < -0.25 + 1e-8);
});

test("skips a segment whose bound reaches the limit", () => {
  assert.equal(convexDeepest(distance, new THREE.Vector3(2, 0, 0), new THREE.Vector3(3, 0, 0), 0), null);
});
