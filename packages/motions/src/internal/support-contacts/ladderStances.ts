import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanClimbLadder,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";

import { BEAT as PLAN_LADDER_ACCESS_BOUNDS_BEAT } from "../climbing/plan-ladder-access-bounds/BEAT";
import { GET_UP_POSES } from "../floor-support/recovery/GET_UP_POSES";
import type { ILadderPlacing } from "./ILadderPlacing";
import type { ILadderStanced } from "./ILadderStanced";
import type { ILadderStep } from "./ILadderStep";

/**
 * The stances of the steps in order: each step places its contacts on their
 * limbs and lets its released hand go, and its stance holds every contact
 * placed so far, by limb.
 */
export function ladderStances(steps: readonly ILadderStep[]): ILadderStanced[] {
  const current: (ILadderPlacing | undefined)[] = [];
  const stances: ILadderStanced[] = [];
  for (const step of steps) {
    for (const placing of step.place)
      current[
        AutoMovieEngineBoneIndex[
          placing.contact.part as IAutoMovieMotionHumanClimbLadder.Limb
        ]
      ] = placing;
    if (step.release !== undefined)
      current[
        AutoMovieEngineBoneIndex[
          step.release === "left" ? "leftHand" : "rightHand"
        ]
      ] = undefined;
    const placings: ILadderPlacing[] = current.filter(
      (placing: ILadderPlacing | undefined): placing is ILadderPlacing =>
        placing !== undefined,
    );
    stances.push({
      stance: {
        contacts: placings.map(
          (placing: ILadderPlacing): IAutoMovieMotionHumanSupport.IContact =>
            placing.contact,
        ),
        event: step.event,
        duration: step.duration ?? PLAN_LADDER_ACCESS_BOUNDS_BEAT,
        ...(step.stood === true ? { prefer: GET_UP_POSES.stood } : {}),
      },
      placings,
    });
  }
  return stances;
}
