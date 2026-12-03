import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { sprintStartSet } from "./sprintStartSet";

/*
 * The sprint start's root and trunk primitive: the pelvis and the spine's share
 * of the trunk's tilt brought in by the into-set share and pushed forward by
 * the square of the drive, the root placed under the hips' trajectory.
 *
 * Part of `athletics.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `primitives`.
 */
export function athleticsSetPrimitives(
  prepared: athleticsSetPrimitives.IPrepared,
): IAutoMovieMotionHumanPrimitive[] {
  const {
    clock,
    into,
    drive,
    pitchDelta,
    target,
    flexed,
    hipsAt,
    push,
    hipsRest,
  }: athleticsSetPrimitives.IPrepared = prepared;
  const pitchDrive: number = 0.25 * target.pitch;
  return [
    {
      channels: ["root", "trunk"],
      reads: ["root", "trunk"],
      start: 0,
      end: clock.end,
      write: (
        posture: IAutoMovieMotionHumanPosture,
        t: number,
      ): IAutoMovieMotionHumanPosture => {
        const w: number = into(t);
        const d: number = drive(t);
        const flexion: number = w - 0.2 * d * d;
        // The spine's share of the trunk's tilt comes in with the pelvis's.
        const pitched: IAutoMovieMotionHumanPosture = {
          ...posture,
          pitch: posture.pitch + pitchDelta * w - pitchDrive * d * d,
          joints: {
            ...posture.joints,
            spine: flexed.spine(posture.joints, flexion),
            chest: flexed.chest(posture.joints, flexion),
          },
        };
        const hips: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          hipsAt(w),
          AutoMovieEngineVector3.scale(push, d * d),
        );
        return {
          ...pitched,
          root: AutoMovieEngineVector3.subtract(
            hips,
            AutoMovieEngineQuaternion.rotateVector(
              humanPostureHeading(pitched),
              hipsRest,
            ),
          ),
        };
      },
    },
  ];
}

/*
 * The `primitives` of `athletics.plan`, built from what that plan prepared.
 */
export namespace athleticsSetPrimitives {
  /*
   * The alternatives of `PlanFlexedBone`'s site.
   */
  export type PlanFlexedBone = "spine" | "chest";

  /*
   * What `athletics.plan` prepared for its `primitives`.
   */
  export interface IPrepared {
    /*
     * The `clock` `athletics.plan` prepared.
     */
    clock: IAutoMovieMotionClock;

    /*
     * The `into` `athletics.plan` prepared.
     */
    into: (t: number) => number;

    /*
     * The `drive` `athletics.plan` prepared.
     */
    drive: (t: number) => number;

    /*
     * The `pitchDelta` `athletics.plan` prepared.
     */
    pitchDelta: number;

    /*
     * The `target` `athletics.plan` prepared.
     */
    target: ReturnType<typeof sprintStartSet>;

    /*
     * The `flexed` `athletics.plan` prepared, by trunk joint.
     */
    flexed: Readonly<
      Record<
        PlanFlexedBone,
        (
          joints: IAutoMovieMotionHumanPosture["joints"],
          ratio: number,
        ) => readonly [number, number, number]
      >
    >;

    /*
     * The `hipsAt` `athletics.plan` prepared.
     */
    hipsAt: ReturnType<typeof AutoMovieEngineVector3.prepareLerp>;

    /*
     * The `push` `athletics.plan` prepared.
     */
    push: IAutoMovieVector3;

    /*
     * The `hipsRest` `athletics.plan` prepared.
     */
    hipsRest: IAutoMovieVector3;
  }
}
