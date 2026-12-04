import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import type { ISprintStartPrimitives } from "./ISprintStartPrimitives";

/** Prepare the trunk and limb writes for the set and first drive. */
export function athleticsSetPrimitives(
  prepared: ISprintStartPrimitives,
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
  }: ISprintStartPrimitives = prepared;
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
