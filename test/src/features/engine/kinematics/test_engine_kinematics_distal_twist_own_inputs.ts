import {
  AutoMovieEngineMotionDistalTwist,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * A distal-twist solve with no continued twist (`reference`), a fit at a key,
 * takes its twist from its own inputs alone: the request, not where the
 * forearm started. The forearm turns about Z within ±90 degrees under a wrist
 * held at identity, and the request is Rz(a) Ry(b). At a forearm twist t the
 * wrist is left Rz(a - t) Ry(b), whose angle 2 acos(cos((a - t) / 2) cos(b /
 * 2)) is least at t = a, so the forearm takes the whole axial share where its
 * range admits it and stops at the nearer end of its range beyond it.
 *
 * Scenarios:
 *
 * 1. a = 30 degrees: the twist is 30 degrees whether the forearm starts at 0,
 *    45 or -70 degrees.
 * 2. a = 120 degrees: the twist is the range's end, 90 degrees, from each of
 *    those starts.
 * 3. Each request solved again after the others, in reverse order, returns the
 *    same twist to the last bit: no solve carries anything to the next.
 *
 * The twist's reading passes through two quaternion products, a swing-twist
 * split and a clinical conversion, so 64 binary64 rounding units in radians
 * bound its error.
 */
export function test_engine_kinematics_distal_twist_own_inputs(): void {
  const degrees: number = 180 / Math.PI;
  const tilt: number = 0.277 * degrees;
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const axes: IAutoMovieJointAxes = {
    flexion: { x: 1, y: 0, z: 0 },
    abduction: { x: 0, y: 1, z: 0 },
    twist: { x: 0, y: 0, z: 1 },
  };
  const hand: IAutoMovieJointPose = {
    bone: "rightHand",
    flexion: 0,
    abduction: 0,
    twist: 0,
  };
  function solve(a: number, from: number): number {
    return (
      AutoMovieEngineMotionDistalTwist.solve({
        joint: {
          bone: "rightLowerArm",
          flexion: 0,
          abduction: 0,
          twist: from,
        },
        effector: hand,
        above: identity,
        lowerBasis: { ...axes, twistPlacement: "distal" },
        lowerFrame: undefined,
        effectorRest: identity,
        effectorBasis: axes,
        effectorFrame: undefined,
        rotation: AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.fromAxisAngle(axes.twist, a),
          AutoMovieEngineQuaternion.fromAxisAngle(axes.abduction, tilt),
        ),
        skeleton: { id: "fixed-wrist", bones: [] },
        clamps: {
          lower: (joint: IAutoMovieJointPose): IAutoMovieJointPose => ({
            ...joint,
            twist: Math.max(-90, Math.min(90, joint.twist ?? 0)),
          }),
          effector: (): IAutoMovieJointPose => hand,
        },
        projectEffector: (): IAutoMovieJointPose => hand,
      }).twist ?? NaN
    );
  }
  const roundoff: number = 64 * Number.EPSILON * degrees;
  const starts: number[] = [0, 45, -70];

  // 1.
  const inside: number[] = starts.map((from: number): number =>
    solve(30, from),
  );
  TestValidator.predicate(
    "a reachable axial share is taken from every start",
    inside.every((t: number): boolean => nclose(t, 30, roundoff)),
  );

  // 2.
  const beyond: number[] = starts.map((from: number): number =>
    solve(120, from),
  );
  TestValidator.predicate(
    "a share beyond the range stops at its nearer end from every start",
    beyond.every((t: number): boolean => t === 90),
  );

  // 3.
  const again: number[] = [...starts]
    .reverse()
    .flatMap((from: number): number[] => [solve(120, from), solve(30, from)]);
  const expected: number[] = [...starts]
    .reverse()
    .flatMap((from: number): number[] => {
      const k: number = starts.indexOf(from);
      return [beyond[k]!, inside[k]!];
    });
  TestValidator.predicate(
    "solving again in reverse order returns the same twists",
    again.every((t: number, i: number): boolean => Object.is(t, expected[i])),
  );
}
