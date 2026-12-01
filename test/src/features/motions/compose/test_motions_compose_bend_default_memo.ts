import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { AutoMovieMotionHumanBend } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBend";
import { motionHumanBendPreparation } from "../../../../../packages/motions/src/compose/internal/motionHumanBendPreparation";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { standPosture } from "../../../../../packages/motions/src/compose/locomotion/stand";

/**
 * The default elbow place a hand target takes answers a repeated request with
 * the place the search finds for it (`motionHumanBendPreparation.defaultBend`).
 *
 * Scenarios, an average man in the quiet stance, both hands sent to a grid of
 * points under several rotations, each request asked twice, then again with
 * its wrist moved a millimetre and with the trunk bent:
 *
 * 1. Every answer, first or repeated, is the place the search itself returns
 *    for that request (`AutoMovieMotionHumanBend.solve`).
 * 2. A changed request is answered with its own place, not a kept one.
 * 3. Changing a returned place leaves the next answer unchanged.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the repeated, moved and bent requests and the search they are compared with.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the default bend and the search on a stored body and compares the places.
 * @evidence contracts/development/testing.md#independent-expectations The search is pure, so a kept place must equal a fresh search of the same request.
 */
export async function test_motions_compose_bend_default_memo(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = standPosture(
    body,
    { x: 0, y: 0, z: 0 },
    0,
  );
  const bent: IAutoMovieMotionHumanPosture = {
    ...standing,
    joints: { ...standing.joints, spine: [20, 0, 0] },
  };
  const bones = poseBones(body, resolveHumanPosture(body, standing).pose);
  function same(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
    return a.x === b.x && a.y === b.y && a.z === b.z;
  }
  let exact: boolean = true;
  let compared: number = 0;
  let isolated: boolean = true;
  for (const side of ["left", "right"] as const) {
    const shoulder: IAutoMovieVector3 = bones.get(
      `${side}UpperArm`,
    )!.worldPosition;
    const sign: number = side === "left" ? 1 : -1;
    for (const offset of OFFSETS)
      for (const rotation of ROTATIONS) {
        const point: IAutoMovieVector3 = {
          x: shoulder.x + sign * offset[0],
          y: shoulder.y + offset[1],
          z: shoulder.z + offset[2],
        };
        const goals: IAutoMovieMotionHumanBend.ISolve[] = [
          { body, posture: standing, side, point, rotation, fallback: "hang" },
          {
            body,
            posture: standing,
            side,
            point: { ...point, x: point.x + 0.001 },
            rotation,
            fallback: "hang",
          },
          { body, posture: bent, side, point, rotation, fallback: "hang" },
        ];
        for (const goal of goals) {
          const truth: IAutoMovieVector3 = AutoMovieMotionHumanBend.solve(goal);
          const first: IAutoMovieVector3 =
            motionHumanBendPreparation.defaultBend(goal);
          first.x += 1;
          const again: IAutoMovieVector3 =
            motionHumanBendPreparation.defaultBend(goal);
          ++compared;
          exact &&= same(again, truth);
          isolated &&= first.x !== again.x;
        }
      }
  }
  TestValidator.predicate(
    "every answer is the search's own place",
    exact && compared > 0,
  );
  TestValidator.predicate("a returned place is the caller's own", isolated);
}

/** Wrist offsets from the shoulder, the first outward, world metres. */
const OFFSETS: readonly (readonly [number, number, number])[] = [
  [-0.25, -0.3, 0.25],
  [-0.15, -0.45, 0.15],
  [0, 0, 0.45],
];

/** Hand rotations from rest. */
const ROTATIONS: readonly (IAutoMovieQuaternion | undefined)[] = [
  undefined,
  AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, 90),
];
