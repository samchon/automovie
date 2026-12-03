import {
  AutoMovieEngineGravity,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieHumanPostureRotation,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import type {
  IJumpAirborneTurningTurning,
} from "../../../../../packages/motions/src/compose/airborne/IJumpAirborneTurningTurning";
import type {
  IJumpFlightFlight,
} from "../../../../../packages/motions/src/compose/airborne/IJumpFlightFlight";
import {
  prepareJumpAirborneTurning,
} from "../../../../../packages/motions/src/compose/airborne/prepareJumpAirborneTurning";
import {
  prepareJumpFlightSolve,
} from "../../../../../packages/motions/src/compose/airborne/prepareJumpFlightSolve";
import { motionHumanBody } from "../../internal/motionHumanBody";
import { nclose } from "../../internal/nclose";
import { throwsError } from "../../internal/throwsError";

/** Rounding of a few square roots and products. */
const ROUNDING: number = 1e-12;

/** Standing still, unturned. */
const STILL: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 0.9, z: 0 },
  yaw: 0,
  pitch: 0,
  roll: 0,
  joints: {},
  limbs: {},
};

/**
 * A jump's flight: `jumpFlight.solve` is the centre's drag-free projectile from
 * take-off to touchdown, `vy = √(2 g apex)`, the flight time solving the
 * landing height and the horizontal speed covering the distance in it, the apex
 * defaulting to 0.06 hip heights plus a tenth of the length plus the climb;
 * `jumpAirborneTurning` declares a turning flight's members and owns the
 * rotation the flight pass hands back: it reads the handed rotation once, at
 * touchdown, and the landing carries that touchdown turn away by Bollo's
 * inertialization over the absorption.
 *
 * Scenarios:
 *
 * 1. A 1 m jump on the level with a 0.5 m apex: vy = √g, T = 2 vy / g, the launch
 *    1 / T along +X, landing at −vy.
 * 2. Without an authored apex, a 0.9 m hip height and a 0.2 m climb give an apex
 *    of 0.054 + 0.1 + 0.2 m. An authored apex of 0.1 m is refused.
 * 3. No turns declare no flight members; a backward somersault is −1 turns, a left
 *    salto's frame a quarter turn about +Y.
 * 4. Handed a 60-degree turn about +X, the turning reads it once, at touchdown
 *    (1.2 s of a 2 s jump): through the absorption to 1.6 s the landing turns
 *    by inertializeOffset(60, 0, 0.4, t − 1.2), and before or after it the
 *    posture is unchanged.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Projectile flight covers the target and hands the airborne turn to touchdown absorption.
 * @evidence contracts/development/testing.md#behavioral-verification Calls flight and rotation preparation on level, raised, and infeasible landings, and reads the touchdown rotation through a fixed absorption window.
 * @evidence contracts/development/testing.md#independent-expectations Gravity, apex and horizontal range give independent launch and landing values. The known touchdown quaternion and absorption endpoints distinguish a carried turn from a discontinuity.
 */
export function test_motions_actions_jump_flight(): void {
  const body = motionHumanBody("m-average");
  const g: number = AutoMovieEngineGravity.STANDARD;

  // 1. The projectile.
  const flight: IJumpFlightFlight = prepareJumpFlightSolve(
    { x: 0, y: 1, z: 0 },
    0.5,
    0.9,
    0,
  )({ x: 1, y: 1, z: 0 });
  const vy: number = Math.sqrt(g);
  TestValidator.predicate(
    "the drag-free projectile",
    nclose(flight.vy, vy, ROUNDING) &&
      nclose(flight.T, (2 * vy) / g, ROUNDING) &&
      nclose(flight.launch.x, g / (2 * vy), ROUNDING) &&
      nclose(flight.land.y, -vy, ROUNDING),
  );

  // 2. The default apex and the climb.
  TestValidator.predicate(
    "the default apex clears the climb; a lower one is refused",
    nclose(
      prepareJumpFlightSolve(
        { x: 0, y: 1, z: 0 },
        undefined,
        0.9,
        0.2,
      )({ x: 1, y: 1.2, z: 0 }).apex,
      0.054 + 0.1 + 0.2,
      ROUNDING,
    ) &&
      throwsError((): unknown =>
        prepareJumpFlightSolve(
          { x: 0, y: 1, z: 0 },
          0.1,
          0.9,
          0.2,
        )({ x: 1, y: 1.2, z: 0 }),
      ),
  );

  // 3. The declared members.
  const backward: IJumpAirborneTurningTurning = prepareJumpAirborneTurning(
    body,
    { somersault: 1, way: "backward" },
    0.5,
    1.2,
    2,
    1.6,
  );
  const left: IJumpAirborneTurningTurning = prepareJumpAirborneTurning(
    body,
    { somersault: 1, way: "left" },
    0.5,
    1.2,
    2,
    1.6,
  );
  const quarter: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
  const momentum: NonNullable<
    IJumpAirborneTurningTurning["flight"]
  >["momentum"] = left.flight!.momentum;
  TestValidator.predicate(
    "the declared turns",
    prepareJumpAirborneTurning(body, undefined, 0.5, 1.2, 2, 1.6).flight ===
      undefined &&
      backward.flight?.momentum.kind === "turns" &&
      backward.flight.momentum.somersault === -1 &&
      momentum.kind === "turns" &&
      momentum.frame !== undefined &&
      Math.abs(
        Math.abs(
          momentum.frame.x * quarter.x +
            momentum.frame.y * quarter.y +
            momentum.frame.z * quarter.z +
            momentum.frame.w * quarter.w,
        ) - 1,
      ) <= ROUNDING,
  );

  // 4. The handback.
  const asked: number[] = [];
  const turn: IAutoMovieHumanPostureRotation = {
    about: { x: 0, y: 1, z: 1 },
    turn: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(60),
  };
  const readers = backward.turned(
    (seconds: number): IAutoMovieHumanPostureRotation => {
      asked.push(seconds);
      return turn;
    },
  );
  function at(t: number): IAutoMovieMotionHumanPosture {
    return readers.landed(STILL, t);
  }
  const decayed: number =
    AutoMovieEngineMotionSampling.prepareInertializeOffset(
      60,
      0,
      0.4,
    )(0.2).value;
  const mid: IAutoMovieMotionHumanPosture = at(1.4);
  TestValidator.predicate(
    "the touchdown turn read once and carried away",
    asked.length === 1 &&
      nclose(asked[0]!, 1.2, ROUNDING) &&
      at(1.1) === STILL &&
      at(1.7) === STILL &&
      mid.rotation !== undefined &&
      nclose(
        (2 * Math.acos(Math.min(1, Math.abs(mid.rotation.turn.w))) * 180) /
          Math.PI,
        decayed,
        1e-9,
      ),
  );
}
