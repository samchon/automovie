import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

import type { IDeepestPoint } from "./IDeepestPoint";
import { convexDeepest } from "./convexDeepest";

// Separation (x - 1)^2 - 1/4 is convex along x; a segment's bound is its least value.
function separation(point: IAutoMovieVector3): number {
  return (point.x - 1) * (point.x - 1) - 0.25;
}
function distance(from: IAutoMovieVector3, to: IAutoMovieVector3): number {
  const low: number = Math.min(from.x, to.x);
  const high: number = Math.max(from.x, to.x);
  return low <= 1 && 1 <= high ? -0.25 : Math.min(separation(from), separation(to));
}

test("finds the deepest point of a segment whose bound is below the limit", () => {
  const deepest: IDeepestPoint | null = convexDeepest(distance, new THREE.Vector3(0, 2, 0), new THREE.Vector3(3, 2, 0), 0, 1e-5);
  assert.ok(deepest !== null);
  assert.ok(Math.abs(deepest.point.x - 1) <= 1e-5);
  assert.equal(deepest.point.y, 2);
  assert.equal(deepest.separation, separation(deepest.point));
  assert.ok(deepest.separation < -0.25 + 1e-8);
});

test("reads one depth for each cut of the segment", () => {
  let reads: number = 0;
  const counted = (from: IAutoMovieVector3, to: IAutoMovieVector3): number => {
    ++reads;
    return distance(from, to);
  };
  assert.ok(convexDeepest(counted, new THREE.Vector3(0, 0, 0), new THREE.Vector3(3, 0, 0), 0, 1e-5));
  // 0.618 ^ 27 of 3 m is the first below 1e-5 m. The first cut compares two depths, each later one reads one more, and the whole segment and the answer are read once.
  assert.equal(reads, 30);
});

test("skips a segment whose bound reaches the limit", () => {
  assert.equal(convexDeepest(distance, new THREE.Vector3(2, 0, 0), new THREE.Vector3(3, 0, 0), 0, 1e-5), null);
});
