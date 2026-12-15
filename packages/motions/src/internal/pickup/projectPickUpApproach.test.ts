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

test("a change of active pair and a failed rate constraint retain earlier clearance", () => {
  const h: number = AutoMovieCoreFilmTolerance.REFINEMENT;
  function collision(_turn: number, _roll: number, at: IAutoMovieVector3): number {
    return Math.max(0, 8 - at.x / h, 4 - at.y / h);
  }
  // The previous key sits six units farther along z and admits three
  // units of travel before impact. The first clear pose is still too fast.
  function speed(_turn: number, _roll: number, at: IAutoMovieVector3): number {
    return Math.max(0, Math.abs(6 - at.z / h) - 3);
  }
  const attempts: IAutoMovieVector3[] = [];
  function admit(turn: number, roll: number, at: IAutoMovieVector3): IAutoMovieVector3 | undefined {
    attempts.push(at);
    if (collision(turn, roll, at) > 0 || speed(turn, roll, at) > 0) return undefined;
    return at;
  }
  const result = projectPickUpApproach(origin, 0.04, 0, true, collision, admit, speed);
  assert.ok(result);
  assert.ok(attempts[0]!.z < 3 * h);
  assert.ok(result.x >= 8 * h && result.y >= 4 * h);
  assert.ok(result.z >= 3 * h && result.z <= 9 * h);
});

test("a blocked flat region and a rejected replay both refuse a projection", () => {
  assert.equal(projectPickUpApproach(origin, 0.04, 0, true, () => 1, () => true), undefined);
  assert.equal(projectPickUpApproach(origin, 0.04, 0, true, () => 0, () => undefined), undefined);
});

test("a free hand can turn at the obstacle and brake on opposite flanks", () => {
  const angle: number = AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE * Math.PI / 180;
  const result = projectPickUpApproach(
    origin, 0.04, 0, true,
    (_turn, _roll, _point, wrist) => Math.max(0, 4 - wrist.y / angle),
    (_turn, _roll, _point, wrist, [left, right]) =>
      wrist.y >= 4 * angle && left >= 3 * angle && right <= -2 * angle
        ? [wrist.y, left, right] : undefined,
    (_turn, _roll, _point, _wrist, [left, right]) =>
      Math.max(0, 3 - left / angle, 2 + right / angle),
    true,
  );
  assert.ok(result);
  assert.ok(result[0]! >= 4 * angle && result[1]! >= 3 * angle && result[2]! <= -2 * angle);
});
