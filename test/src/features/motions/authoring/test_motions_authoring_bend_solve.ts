import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanBend,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * Bend places the elbow on the requested wrist circle and preserves ROM,
 * fallback and refusal at the wrist read.
 *
 * Scenarios:
 *
 * 1. The live least-strain solve keeps the segment lengths for a wrist
 *    below and forward of the shoulder. Translating the posture and wrist
 *    translates the elbow. Mirroring the wrist and arm mirrors the elbow.
 * 2. The level and forearm-level objectives keep the lengths and move the
 *    elbow toward the relevant endpoint's height.
 * 3. A wrist that needs one degree beyond elbow flexion ROM lies within
 *    geometric reach. Binding its posture succeeds. Reading the wrist
 *    refuses on the elbow or takes the caller's fallback.
 * 4. Fixed keys fit eagerly with the same mirrored hints and ROM behavior.
 *    Repeated, reversed and shuffled reads never read the wrist inputs again.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the limb geometry, transformations, level objectives and ROM refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public Bend readers on a stored arm, a mirrored arm, and a wrist just beyond its flexion range.
 * @evidence contracts/development/testing.md#independent-expectations Canonical rest distances define the limb lengths, reflection and translation determine the related elbow points, and the law of cosines determines the wrist distance for the out-of-range flexion.
 */
export async function test_motions_authoring_bend_solve(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };
  const shoulder: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.leftUpperArm]!;
  const middle: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.leftLowerArm]!;
  const wrist: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.leftHand]!;
  const upper: number = AutoMovieEngineVector3.distance(shoulder, middle);
  const forearm: number = AutoMovieEngineVector3.distance(middle, wrist);
  const point: IAutoMovieVector3 = {
    x: shoulder.x + 0.2,
    y: shoulder.y - 0.3,
    z: shoulder.z + 0.25,
  };
  function keeps(elbow: IAutoMovieVector3): boolean {
    return (
      nclose(AutoMovieEngineVector3.distance(shoulder, elbow), upper, 1e-6) &&
      nclose(AutoMovieEngineVector3.distance(elbow, point), forearm, 1e-6)
    );
  }
  const fixed = { body, side: "left" } as const;
  const solve = AutoMovieMotionHumanBend.prepareSolve(fixed);
  const request = { posture, point };
  const elbow: IAutoMovieVector3 = solve(request);
  TestValidator.predicate(
    "the live elbow keeps both segment lengths",
    keeps(elbow),
  );

  const shift: IAutoMovieVector3 = { x: 0.4, y: -0.2, z: 0.56 };
  TestValidator.predicate(
    "the live solve follows the new root and wrist",
    vclose(
      solve({
        posture: { ...posture, root: shift },
        point: AutoMovieEngineVector3.add(point, shift),
      }),
      AutoMovieEngineVector3.add(elbow, shift),
      1e-6,
    ),
  );
  const right = AutoMovieMotionHumanBend.prepareSolveAt({
    body,
    side: "right",
  })({ posture });
  TestValidator.predicate(
    "the mirrored wrist on the other arm mirrors the elbow",
    vclose(right({ point: mirror(point) }), mirror(elbow), 1e-4),
  );

  const level: IAutoMovieVector3 = AutoMovieMotionHumanBend.prepareLevel(fixed)(
    request,
  );
  const forearmLevel: IAutoMovieVector3 =
    AutoMovieMotionHumanBend.prepareForearmLevel(fixed)(request);
  TestValidator.predicate(
    "the level objectives keep both lengths and bring the segments nearer level",
    keeps(level) &&
      keeps(forearmLevel) &&
      Math.abs(level.y - shoulder.y) <= Math.abs(elbow.y - shoulder.y) + 0.001 &&
      Math.abs(forearmLevel.y - point.y) <= Math.abs(elbow.y - point.y) + 0.001,
  );

  const flexion: number = AutoMovieEngineKinematics.getConstraint(
    "leftLowerArm",
    body.bones[AutoMovieEngineBoneIndex.leftLowerArm]!.constraint,
  )!.flexion!.max + 1;
  const distance: number = Math.sqrt(
    upper ** 2 +
      forearm ** 2 +
      2 * upper * forearm * Math.cos((flexion * Math.PI) / 180),
  );
  const tooFolded: IAutoMovieVector3 = {
    ...shoulder,
    z: shoulder.z + distance,
  };
  const onPosture = AutoMovieMotionHumanBend.prepareSolveAt(fixed)({ posture });
  const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    (): IAutoMovieVector3 => onPosture({ point: tooFolded }),
  );
  TestValidator.predicate(
    "a geometrically reachable wrist beyond flexion ROM refuses when read",
    distance > Math.abs(upper - forearm) &&
      distance < upper + forearm &&
      refusal?.kind === "reach" &&
      refusal.axis === "elbow",
  );
  const withFallback = AutoMovieMotionHumanBend.prepareSolveAt({
    ...fixed,
    fallback: "tucked",
  })({ posture });
  TestValidator.predicate(
    "the same wrist uses the separately authored preset",
    vclose(
      withFallback({ point: tooFolded }),
      AutoMovieMotionHumanBend.prepareArm(body, "left", "tucked")(posture),
      1e-9,
    ),
  );

  let wristReads: number = 0;
  const moved: IAutoMovieVector3 = AutoMovieEngineVector3.add(point, shift);
  const keyed: ReturnType<typeof AutoMovieMotionHumanBend.prepareSolveKeys> =
    AutoMovieMotionHumanBend.prepareSolveKeys(fixed, [
      {
        time: 0.25,
        posture,
        get point(): IAutoMovieVector3 {
          ++wristReads;
          return point;
        },
      },
      {
        time: 0.75,
        posture: { ...posture, root: shift },
        get point(): IAutoMovieVector3 {
          ++wristReads;
          return moved;
        },
      },
    ]);
  const mirrored: ReturnType<typeof AutoMovieMotionHumanBend.prepareSolveKeys> =
    AutoMovieMotionHumanBend.prepareSolveKeys({ body, side: "right" }, [
      { time: 0.25, posture, point: mirror(point) },
    ]);
  const preparedReads: number = wristReads;
  TestValidator.predicate(
    "keyed hints match both live fits and replay without reading wrist inputs",
    preparedReads > 0 &&
      [0.75, 0.25, 0.25, 0.75, 0.25].every((t: number): boolean =>
        vclose(
          keyed(t)!,
          t === 0.25 ? elbow : AutoMovieEngineVector3.add(elbow, shift),
          1e-6,
        ),
      ) &&
      wristReads === preparedReads &&
      vclose(mirrored(0.25)!, mirror(elbow), 1e-4) &&
      keyed(0.5) === undefined,
  );

  const refusedKey: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanBend.prepareSolveKeys(fixed, [
        { time: 0.25, posture, point: tooFolded },
      ]),
  );
  const fallbackKey: ReturnType<typeof AutoMovieMotionHumanBend.prepareSolveKeys> =
    AutoMovieMotionHumanBend.prepareSolveKeys(
      { ...fixed, fallback: "tucked" },
      [{ time: 0.25, posture, point: tooFolded }],
    );
  TestValidator.predicate(
    "a fixed wrist beyond ROM refuses during preparation or takes the preset",
    refusedKey?.kind === "reach" &&
      refusedKey.axis === "elbow" &&
      vclose(fallbackKey(0.25)!, withFallback({ point: tooFolded }), 1e-9),
  );
}

/** Reflect a world point across the performer's median plane. */
function mirror(point: IAutoMovieVector3): IAutoMovieVector3 {
  return { ...point, x: -point.x };
}
