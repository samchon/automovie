import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * The calibrated ankle cross reads each certified leg pose by placing the
 * moving leg alone, and that reading equals the whole skeleton's frames of the
 * same bones.
 *
 * Scenarios:
 *
 * 1. Both legs, raised and crossed through three hip and knee settings, give the
 *    identical frame for the thigh, shin, foot and toes, while placing fewer
 *    bones than the whole skeleton.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The summary names the narrowed reading and its equality; the scenario lists the legs and settings.
 * @evidence contracts/development/testing.md#behavioral-verification Resolves a stored body's poses through the motion package's own pose reader, whole and requested.
 * @evidence contracts/development/testing.md#independent-expectations The whole skeleton's frames are the reference; every coordinate must be the identical double.
 */
export async function test_motions_everyday_ankle_cross_leg_reading(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry: IAutoMoviePose = motionActionContext(body, {}).entry.pose;
  const settings: readonly [number, number, number][] = [
    [70, 10, 90],
    [95, -15, 120],
    [40, 25, 60],
  ];
  for (const side of ["left", "right"] as const) {
    const upper: AutoMovieHumanoidBone = `${side}UpperLeg`;
    const lower: AutoMovieHumanoidBone = `${side}LowerLeg`;
    const moving: ReadonlySet<AutoMovieHumanoidBone> =
      new Set<AutoMovieHumanoidBone>([
        upper,
        lower,
        `${side}Foot`,
        `${side}Toes`,
      ]);
    for (const [flexion, abduction, knee] of settings) {
      const pose: IAutoMoviePose = {
        ...entry,
        joints: [
          ...entry.joints.filter(
            ({ bone }): boolean => bone !== upper && bone !== lower,
          ),
          { bone: upper, flexion, abduction, twist: 5 },
          { bone: lower, flexion: knee, abduction: null, twist: null },
        ],
      };
      const whole: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
        poseBones(body, pose);
      const leg: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
        body,
        pose,
        undefined,
        moving,
      );
      TestValidator.predicate(
        `the ${side} leg at ${flexion}, ${abduction} and ${knee} degrees`,
        leg.size < whole.size &&
          [...moving].every((bone: AutoMovieHumanoidBone): boolean => {
            const a: IAutoMovieResolvedBone | undefined = leg.get(bone);
            const b: IAutoMovieResolvedBone | undefined = whole.get(bone);
            return (
              a !== undefined &&
              b !== undefined &&
              JSON.stringify([a.worldPosition, a.worldRotation]) ===
                JSON.stringify([b.worldPosition, b.worldRotation])
            );
          }),
      );
    }
  }
}
