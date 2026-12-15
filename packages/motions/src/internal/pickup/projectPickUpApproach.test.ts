import { nclose } from "@automovie/config";
import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { projectPickUpApproach } from "./projectPickUpApproach";

const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

test("a free wrist shares clearance with swivel and twist at a constrained key", () => {
  const h: number = AutoMovieCoreFilmTolerance.REFINEMENT;
  const angle: number = AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE * Math.PI / 180;
  function score(turn: number, roll: number, at: IAutoMovieVector3): number {
    return Math.max(0, 9 - at.x / h - (turn - roll) / angle);
  }
  function admit(turn: number, roll: number, at: IAutoMovieVector3): number[] | undefined {
    if (score(turn, roll, at) > 0 || at.x > 4 * h) return undefined;
    return [turn / angle, -roll / angle, at.x / h, at.y, at.z];
  }
  assert.equal(projectPickUpApproach(origin, 0.04, 0, false, score, admit), undefined);
  const placed = projectPickUpApproach(origin, 0.04, 0, true, score, admit);
  assert.ok(placed);
  // The plane normal in refinement units is (1, -1, 1). Moving one
  // unit beyond its projection adds 1/sqrt(3) on each active axis.
  for (const axis of placed.slice(0, 3))
    assert.ok(nclose(axis, 3 + 1 / Math.sqrt(3), 1e-12));
  assert.deepEqual(placed.slice(3), [0, 0]);
});

test("a blocked flat region and a rejected replay both refuse a projection", () => {
  assert.equal(projectPickUpApproach(origin, 0.04, 0, true, () => 1, () => true), undefined);
  assert.equal(projectPickUpApproach(origin, 0.04, 0, true, () => 0, () => undefined), undefined);
});
