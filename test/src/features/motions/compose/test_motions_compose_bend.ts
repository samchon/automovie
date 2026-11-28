import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolve,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanBend } from "../../../../../packages/motions/src/compose/internal/AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanResolve } from "../../../../../packages/motions/src/compose/internal/AutoMovieMotionHumanResolve";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";
import { throwsError } from "../../internal/throwsError";

/**
 * How near a solved elbow keeps the arm's segment lengths, metres: the swivel
 * circle is exact, so only the sweep's refinement and its rounding remain.
 */
const LENGTH: number = 1e-6;

/**
 * `AutoMovieMotionHumanBend.solve` places an elbow on the circle a wrist's
 * place leaves it about the shoulder-to-wrist line, the allowed place of least
 * strain; `strain` scores a place, `turn` moves one about the line.
 *
 * The average man stands with his arms down; the left wrist is asked 0.15 m up
 * and 0.2 m forward of where it hangs.
 *
 * Scenarios:
 *
 * 1. The solved elbow keeps the upper arm's and the forearm's lengths.
 * 2. It is the least strained: a place turned 30 degrees either way about the line
 *    strains no less.
 * 3. A turned place stays as far from the shoulder.
 * 4. A wrist beyond reach is refused, and with a fallback gives a hint.
 *
 * The body is built whole (`humanFixtureBody`): the solve reads the body's pose
 * rig, topology, rest and hanging arms, and the shoulder it is checked against
 * is read by forward kinematics on the whole body, records only
 * `AutoMovieMotionHumanBody.create` derives from the stored rig and profile.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the reachable elbow, segment length preservation, two neighbouring strain comparisons, turning radius and fallback.
 * @evidence contracts/development/testing.md#behavioral-verification Calls HumanBend.solve, strain and turn with a target relative to the stored rig's shoulder and a separate far target.
 * @evidence contracts/development/testing.md#independent-expectations The authored rig lengths bound both segments. Rotation about the reach line preserves shoulder distance. Strain comparisons at plus and minus 30 degrees test the local choice, and a target beyond arm length exercises refusal and fallback.
 */
export async function test_motions_compose_bend(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const raw: IAutoMovieMotionHumanBend.IShares = {
    out: 0.2,
    up: -0.4,
    forward: 0.6,
  };
  const direct: IAutoMovieMotionHumanResolve.IBend =
    AutoMovieMotionHumanResolve.bend(
      body,
      { type: "shares", shares: raw },
      0.1,
    );
  const legacy: IAutoMovieMotionHumanResolve.IBend =
    AutoMovieMotionHumanResolve.bend(body, raw, 0.1);
  const named: IAutoMovieMotionHumanResolve.IBend =
    AutoMovieMotionHumanResolve.bend(body, { type: "preset", name: "hang" });
  TestValidator.predicate(
    "tagged and legacy elbow desires keep their metres",
    nclose(direct.metres.x, 0.3 * body.measure.upperArm, LENGTH) &&
      nclose(direct.metres.y, -0.4 * body.measure.upperArm, LENGTH) &&
      nclose(direct.metres.z, 0.6 * body.measure.upperArm, LENGTH) &&
      nclose(direct.metres.x, legacy.metres.x, LENGTH) &&
      nclose(
        named.metres.y,
        AutoMovieMotionHumanResolve.bend(body, "hang").metres.y,
        LENGTH,
      ),
  );
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };
  const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
    body,
    resolveHumanPosture(body, posture),
  );
  const shoulder: IAutoMovieVector3 = bones.get("leftUpperArm")!.worldPosition;
  const resting: IAutoMovieVector3 = bones.get("leftLowerArm")!.worldPosition;
  const wrist: IAutoMovieVector3 = bones.get("leftHand")!.worldPosition;
  function distance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
    return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  }
  const upper: number = distance(shoulder, resting);
  const forearm: number = distance(resting, wrist);
  const request: IAutoMovieMotionHumanBend.ISolve = {
    body,
    posture,
    side: "left",
    point: { x: wrist.x, y: wrist.y + 0.15, z: wrist.z + 0.2 },
  };

  // 1. The segment lengths.
  const elbow: IAutoMovieVector3 = AutoMovieMotionHumanBend.solve(request);
  TestValidator.predicate(
    "the elbow keeps both segments' lengths",
    nclose(distance(shoulder, elbow), upper, LENGTH) &&
      nclose(distance(elbow, request.point), forearm, LENGTH),
  );

  // 2. Least strain.
  const least: number = AutoMovieMotionHumanBend.strain(request, elbow);
  TestValidator.predicate(
    "a turned place strains no less",
    [30, -30].every(
      (degrees: number): boolean =>
        AutoMovieMotionHumanBend.strain(
          request,
          AutoMovieMotionHumanBend.turn(request, elbow, degrees),
        ) >=
        least - 1e-9,
    ),
  );

  // 3. A turn stays on the circle.
  TestValidator.predicate(
    "a turned place stays as far from the shoulder",
    nclose(
      distance(shoulder, AutoMovieMotionHumanBend.turn(request, elbow, 45)),
      upper,
      LENGTH,
    ),
  );

  // 4. Beyond reach.
  const far: IAutoMovieMotionHumanBend.ISolve = {
    ...request,
    point: { x: wrist.x, y: wrist.y, z: wrist.z + 2 },
  };
  TestValidator.predicate(
    "beyond reach refused, with a fallback a hint",
    throwsError((): IAutoMovieVector3 => AutoMovieMotionHumanBend.solve(far)) &&
      distance(
        shoulder,
        AutoMovieMotionHumanBend.solve({
          ...far,
          fallback: { out: 0, up: -1, forward: 0 },
        }),
      ) < 1,
  );
}
