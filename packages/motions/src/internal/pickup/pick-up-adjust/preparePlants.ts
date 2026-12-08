import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

import type { IStance as IPickUpPostureStance } from "../pick-up-posture/IStance";
import type { IPlanted as IPickUpAdjustPlanted } from "./IPlanted";
import type { PlantsPart } from "./PlantsPart";

/**
 * Both feet's plant windows over a pick up: each planted throughout, but a
 * foot that steps, planted from its landing on the way down to its lifting on
 * the way back, the stance's share mapped to the pick up's seconds through
 * its minimum-jerk descent over the reach and return after the lift.
 * Parameter stance: The stance the pick up took, if any.
 * Parameter planted: The feet the entry bears on and the frame each bears on,
 * when the caller reads its entry: a foot the entry holds off any support
 * (a seated body's hanging foot) keeps no plant window unless it steps, and
 * a planted foot keeps its own support frame. Both feet on the ground when
 * absent.
 * Returns: From the reach's length (seconds), when the lift ends (seconds),
 * the return's length (seconds) and the share of the way down the stance
 * holds at the lift's end, from which the return goes up
 * (`pickUpLift.IRaise.share`; 1 where the lift does not straighten it), the
 * windows, shares of the pick up's length.
 */
export function preparePlants(
  stance: IPickUpPostureStance | null,
  planted?: IPickUpAdjustPlanted,
): (
  reach: number,
  end: number,
  up: number,
  lifted: number,
) => IAutoMovieMotionHumanContactWindow[] {
  const step: IPickUpPostureStance["step"] = stance?.step;
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const timeOf: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerkTime
  > = AutoMovieEngineMotionSampling.prepareMinimumJerkTime();
  return (
    reach: number,
    end: number,
    up: number,
    lifted: number,
  ): IAutoMovieMotionHumanContactWindow[] => {
    const duration: number = end + up;
    // A share of the reach, and the second of the return at which the way
    // back, from `lifted` down to none, passes the share of the way it had
    // then.
    function down(ratio: number): number {
      return (reach * ratio) / duration;
    }
    function back(ratio: number): number {
      return (
        (end + up * timeOf(1 - share(ratio) / lifted)) / duration
      );
    }
    return (["left", "right"] as const).flatMap(
      (foot: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow[] => {
        const part: PlantsPart = foot === "left" ? "leftFoot" : "rightFoot";
        const ground: IAutoMovieMotionHumanContactWindow["support"] = {
          kind: "ground",
        };
        if (step === undefined || step.side !== foot) {
          // The foot keeps the entry's contact: its own support frame, or
          // none for a foot the entry holds off any support.
          if (planted === undefined)
            return [
              { part, kind: "plant", start: 0, end: 1, support: ground },
            ];
          const kept:
            | IAutoMovieMotionHumanContactWindow["support"]
            | undefined =
            foot === "left" ? planted.leftFoot : planted.rightFoot;
          return kept === undefined
            ? []
            : [{ part, kind: "plant", start: 0, end: 1, support: kept }];
        }
        return [
          ...(step.off > 0
            ? [
                {
                  part,
                  kind: "plant" as const,
                  start: 0,
                  end: down(step.off),
                  support: ground,
                },
              ]
            : []),
          {
            part,
            kind: "plant",
            start: down(step.on),
            end: back(step.on),
            support: ground,
          },
          ...(step.off > 0
            ? [
                {
                  part,
                  kind: "plant" as const,
                  start: back(step.off),
                  end: 1,
                  support: ground,
                },
              ]
            : []),
        ];
      },
    );
  };
}
