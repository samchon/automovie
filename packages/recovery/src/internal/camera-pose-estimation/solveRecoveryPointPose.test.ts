import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type { IAutoMovieRecoveryResectionDesign } from "../contracts";

import { solveRecoveryPointPose } from "./solveRecoveryPointPose";

describe("solveRecoveryPointPose", (): void => {
  const budget = { maxSingularSweeps: 64, maxRefinementIterations: 64 };
  function aim(point: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple {
    const length: number = Math.hypot(...point);
    return [point[0] / length, point[1] / length, point[2] / length];
  }
  /** World points are the camera coordinates, so the true pose is the identity. */
  function solve(points: AutoMovieVector3Tuple[]): IAutoMovieRecoveryResectionDesign.IMinimum[] {
    const design: IAutoMovieRecoveryResectionDesign = solveRecoveryPointPose(points.map(aim), points, 1e-8, budget);
    return [design, ...design.alternatives];
  }
  function identity({ pose }: IAutoMovieRecoveryResectionDesign.IMinimum): boolean {
    return (
      pose.rotation.every((value: number, at: number): boolean => Math.abs(value - (at % 4 === 0 ? 1 : 0)) <= 1e-7) &&
      pose.translation.every((value: number): boolean => Math.abs(value) <= 1e-6)
    );
  }
  function spread(count: number, depth: (x: number, y: number, at: number) => number): AutoMovieVector3Tuple[] {
    return Array.from({ length: count }, (_: unknown, at: number): AutoMovieVector3Tuple => {
      const x: number = (((at * 7) % 23) - 11) / 6,
        y: number = (((at * 11) % 29) - 14) / 7;
      return [x, y, depth(x, y, at)];
    });
  }

  test("places solid and flat sets by the same law", (): void => {
    const solid: IAutoMovieRecoveryResectionDesign.IMinimum[] = solve(spread(12, (_x, _y, at): number => 7 + (at % 5)));
    const flat: IAutoMovieRecoveryResectionDesign.IMinimum[] = solve(spread(12, (x, y): number => 7 + x / 2 + y / 3));
    assert.ok(identity(solid[0]!) && identity(flat[0]!));
    assert.ok(solid[0]!.rayError <= 1e-9 && flat[0]!.rayError <= 1e-9);
  });

  test("orders the minima of a far flat set by their distance from the rays", (): void => {
    const found: IAutoMovieRecoveryResectionDesign.IMinimum[] = solve(spread(20, (x, y): number => 60 + 0.6 * x + 0.3 * y));
    assert.ok(found.length >= 2, "a tilt and its mirror");
    assert.ok(identity(found[0]!));
    for (let at: number = 1; at < found.length; at++) assert.ok(found[at]!.rayError >= found[at - 1]!.rayError);
  });

  test("refuses sets that leave the pose open", (): void => {
    assert.throws(() => solve([[0, 0, 5], [1, 0, 5]]), /at least three points/u);
    assert.throws(() => solve([[1, 1, 5], [1, 1, 5], [1, 1, 5]]), /all points are one/u);
    assert.throws(() => solve([[-1, 0, 5], [0, 0, 5], [1, 0, 5], [2, 0, 5]]), /fewer than two directions/u);
    assert.throws(() => solve([[-1, 0.2, 5], [0, 0.3, 5.5], [1, 0.4, 6], [2, 0.5, 6.5]]), /rank-degenerate/u);
    assert.throws(
      () => solveRecoveryPointPose([[0, 0, 1], [0, 0, 1], [0, 0, 1]], [[0, 0, 5], [0, 1, 5], [1, 0, 5]], 1e-8, budget),
      /parallel rays/u,
    );
  });

  test("counts the starts that ended without a minimum", (): void => {
    const points: AutoMovieVector3Tuple[] = spread(12, (_x, _y, at): number => 7 + (at % 5));
    // Exact rays make the pose of a triangle a minimum without a step. The other starts need steps.
    const idle: IAutoMovieRecoveryResectionDesign =
      solveRecoveryPointPose(points.map(aim), points, 1e-8, { ...budget, maxRefinementIterations: 0 });
    assert.ok(identity(idle));
    assert.ok(idle.unfinishedSearches > 0);
    assert.equal(solveRecoveryPointPose(points.map(aim), points, 1e-8, budget).unfinishedSearches, 0);
  });

  test("names a spent budget and not a pose behind the camera", (): void => {
    const points: AutoMovieVector3Tuple[] = spread(12, (_x, _y, at): number => 7 + (at % 5));
    // Rays that are off by about 0.01 agree with no start, so each one needs a step.
    const rays: AutoMovieVector3Tuple[] = points.map(([x, y, z], at): AutoMovieVector3Tuple =>
      aim([x + (at % 2 === 0 ? 0.07 : -0.07), y + (at % 3 === 0 ? 0.07 : -0.035), z]));
    assert.throws(
      () => solveRecoveryPointPose(rays, points, 1e-8, { ...budget, maxRefinementIterations: 0 }),
      /did not end within its budget/u,
    );
    assert.ok(solveRecoveryPointPose(rays, points, 1e-8, budget).rayError > 0);
  });
});
