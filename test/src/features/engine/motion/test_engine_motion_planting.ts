import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionPlanting,
} from "@automovie/engine";
import type {
  IAutoMoviePinStanceTargets,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { vclose } from "../../internal/vclose";

/**
 * Timed support keeps or releases a named opening pin at exact seconds.
 *
 * Scenarios:
 *
 * 1. An opening target survives the first boundary at the same ground height.
 * 2. A second boundary withdraws its support and pins the foot at the new
 *    height without recording a swing touchdown.
 * 3. After real swing, the next pin records the approach over its sample step.
 * 4. An intervening read with different opening targets leaves the first read
 *    reproducible.
 */
export function test_engine_motion_planting(): void {
  const pin: AutoMovieEngineMotionPlanting.PinStance =
    AutoMovieEngineMotionPlanting.preparePinStanceTargets({
      legs: [{ foot: "leftFoot", upper: "leftUpperLeg", lower: "leftLowerLeg" }],
      times: [0, 0.125, 0.25, 0.5, 0.625, 0.75, 1],
      groundAt: (): number => {
        throw new Error("The timed support owns the ground lookup.");
      },
      support: {
        boundaries: [0.5, 0.25],
        at: (t: number, point: IAutoMovieVector3): number | null =>
          t < 0.5 ? 0 : point.x < 1 ? null : 0.25,
      },
      tolerance: 0,
    });
  const samples: IAutoMovieResolvedBones[] = [
    foot(0, 0),
    foot(0.125, 0),
    foot(0.25, 0),
    foot(1.125, 0.25),
    foot(1.25, 0.5),
    foot(1.5, 0.25),
    foot(2, 0.25),
  ];
  const index: number = AutoMovieEngineBoneIndex.leftFoot;
  const carried: IAutoMovieVector3[] = [];
  carried[index] = { x: -0.25, y: 0, z: 0 };
  const first: IAutoMoviePinStanceTargets.IResult = pin(samples, carried);
  const withoutOpening: IAutoMoviePinStanceTargets.IResult = pin(samples);
  const again: IAutoMoviePinStanceTargets.IResult = pin(samples, carried);

  TestValidator.equals(
    "exact sample spans and named foot",
    first.plants.map(({ foot, start, end }) => [foot, start, end]),
    [
      ["leftFoot", 0, 0.25],
      ["leftFoot", 0.5, 0.5],
      ["leftFoot", 0.75, 1],
    ],
  );
  for (const [sample, x, y] of [
    [0, -0.25, 0],
    [1, -0.25, 0],
    [2, -0.25, 0],
    [3, 1.125, 0.25],
    [5, 1.5, 0.25],
    [6, 1.5, 0.25],
  ] as const) {
    const expected: IAutoMovieVector3 = { x, y, z: 0 };
    TestValidator.predicate(
      `pin at sample ${sample} on both reads`,
      vclose(first.targets[sample]![index]!, expected, 1e-12) &&
        vclose(again.targets[sample]![index]!, expected, 1e-12),
    );
  }
  TestValidator.predicate(
    "only swing produces a touchdown velocity",
    first.targets[4]![index] === undefined &&
      first.plants[0]!.touchdown === undefined &&
      first.plants[1]!.touchdown === undefined &&
      vclose(first.plants[2]!.touchdown!, { x: 2, y: -2, z: 0 }, 1e-12) &&
      vclose(
        withoutOpening.plants[0]!.position,
        { x: 0, y: 0, z: 0 },
        1e-12,
      ),
  );
}

function foot(x: number, y: number): IAutoMovieResolvedBones {
  const resolved: IAutoMovieResolvedBone[] = [];
  resolved[AutoMovieEngineBoneIndex.leftFoot] = {
    bone: "leftFoot",
    localRotation: { x: 0, y: 0, z: 0, w: 1 },
    worldRotation: { x: 0, y: 0, z: 0, w: 1 },
    worldPosition: { x, y, z: 0 },
  };
  return resolved;
}
