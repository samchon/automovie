import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IWalkPostureReached } from "../../locomotion/IWalkPostureReached";
import type { IWalkReachStance } from "../../locomotion/IWalkReachStance";
import type { IWalkStepFootFlight } from "../../walk-step-schedule/IWalkStepFootFlight";
import type { IWalkStepFootScheduled } from "../../walk-step-schedule/IWalkStepFootScheduled";
import { type IWalkReachGround } from "../IWalkReachGround";
import type { IReach } from "./IReach";
import type { ISwing } from "./ISwing";
import type { Ranged } from "./Ranged";

/**
 * One foot as reached.
 */
export function prepareReach(
  side: AutoMovieHumanSide,
  ranged: Ranged,
  places: readonly (number | undefined)[],
  prepared: readonly ISwing[],
): IReach {
  return (
    settled: IWalkReachGround,
    foot: IWalkStepFootScheduled,
  ): IWalkPostureReached => {
    const swing: IWalkStepFootFlight | undefined = foot.swing;
    if (swing === undefined) {
      const { end, contact }: IWalkReachStance = settled.stances[side]();
      return { ...end, contact };
    }
    const place: number | undefined = places[swing.place];
    const own: ISwing | undefined =
      place === undefined ? undefined : prepared[place];
    if (own === undefined)
      throw new Error(
        `walkLocomoteSolve: the ${side} swing from ${swing.off} s is not prepared.`,
      );
    return ranged(
      settled,
      own.read(swing.u),
      own.fades ? swing.u : Math.min(swing.u, 0.5),
      own.excess,
      Math.max(0, own.lift(swing.u)[0] ?? 0),
      own.flexion,
    );
  };
}
