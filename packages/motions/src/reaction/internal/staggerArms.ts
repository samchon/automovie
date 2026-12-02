import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

import { humanArmAnglesAngles } from "../../compose/internal/AutoMovieMotionHumanArmAngles";
import { motionHumanArmJointCarry } from "../../compose/internal/motionHumanArmJointCarry";
import { staggerBounds } from "./staggerBounds";
import { staggerRecover } from "./staggerRecover";
import { humanTimingSeconds } from "../../compose/internal/humanTimingSeconds";

/*
 * A stagger's arms: both abduct from the entry's angles as balance reactions,
 * `staggerBounds.ABDUCTION` from `staggerBounds.ONSET` after the push to the
 * first step's landing (Weerdesteyn, Laing and Robinovitch 2008, Exp Brain Res
 * 186:571), and come down by a minimum-jerk share from the last step's landing
 * to the stagger's end, each let out further where it would pass into the body
 * by the plan-time carriage `carried` returns: the let-out of each side at a
 * second, left then right, from the plan's knot trajectory.
 * Parameter body: The body.
 * Parameter entry: The entry state the arms abduct from.
 * Parameter recovery: The recovery whose first and last landings time the arms.
 * Parameter duration: The stagger's seconds.
 * Parameter carried: The plan's let-out reader, degrees by side; none before the
 * plan has read it.
 * Returns: The arms' primitive over the whole stagger.
 */
export function prepareStaggerArms(
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMovieMotionHumanEntryState,
  recovery: staggerRecover.IRecovery,
  duration: number,
  carried: ((t: number) => readonly number[]) | undefined,
): IAutoMovieMotionHumanPrimitive {
  const swing: number = recovery.steps[0]!.land;
  const held: Record<
    AutoMovieHumanSide,
    IAutoMovieMotionHumanArmAngles.IAngles
  > = {
    left: humanArmAnglesAngles(entry.pose, "left"),
    right: humanArmAnglesAngles(entry.pose, "right"),
  };
  const onset: number = humanTimingSeconds(staggerBounds.ONSET);
  const end: number = recovery.steps.at(-1)!.land;
  function raised(t: number): number {
    const rise: number = AutoMovieEngineMotionSampling.minimumJerkShare(
      Math.min(1, Math.max(0, (t - onset) / (swing - onset))),
    );
    const fall: number = AutoMovieEngineMotionSampling.minimumJerkShare(
      Math.min(1, Math.max(0, (t - end) / (duration - end))),
    );
    return staggerBounds.ABDUCTION * Math.max(0, rise - fall);
  }
  return {
    channels: ["leftArm", "rightArm"],
    start: 0,
    end: duration,
    write: (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ): IAutoMovieMotionHumanPosture => {
      const more: number = raised(t);
      const letOut: readonly number[] =
        carried === undefined ? [0, 0] : carried(t);
      function out(side: AutoMovieHumanSide): number {
        return letOut[side === "left" ? 0 : 1]!;
      }
      function abducted(
        side: AutoMovieHumanSide,
      ): IAutoMovieMotionHumanArmAngles.IAngles {
        return {
          ...held[side],
          upper: [
            held[side].upper[0],
            held[side].upper[1] + more + out(side),
            held[side].upper[2],
          ],
        };
      }
      return motionHumanArmJointCarry(
        body,
        posture,
        { left: abducted("left"), right: abducted("right") },
        0,
      );
    },
  };
}
