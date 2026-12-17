import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanReach,
  IAutoMovieVector3,
} from "@automovie/interface";

import { retryPointingTouch } from "./retryPointingTouch";
import type { touchLegAlternatives } from "./touchLegAlternatives";

/**
 * Submit only distinct alternatives to a refused nominal arm. A successful
 * plan or a pace handover ends the search before any later arm is built.
 * The two elbow variants borrow the already built full and compact stages.
 */
export function retryTouchArm<
  Arm extends Pick<IAutoMovieMotionHumanReach.IArm, "side" | "elbow">,
  Result,
>(
  nominal: Arm,
  goal: IAutoMovieMotionHumanEffectorGoal,
  pointing: boolean,
  legs: ReturnType<typeof touchLegAlternatives>,
  elbow: IAutoMovieMotionHumanReach.IElbow | undefined,
  armOf: (
    side: AutoMovieHumanSide,
    target: IAutoMovieMotionHumanEffectorGoal,
    approach?: number,
    retreat?: number,
    lifted?: (height: number) => IAutoMovieMotionHumanEffectorGoal,
  ) => Arm,
  retry: (label: string, request: Arm) => Result | undefined,
  pole?: IAutoMovieVector3,
  hand?: { lead: number; breadth: number },
): Result | undefined {
  if (pointing) {
    const tilted: Result | undefined = retryPointingTouch<Result>(
      nominal.side,
      goal,
      legs,
      (
        label: string,
        directed: IAutoMovieMotionHumanEffectorGoal,
        path?: (typeof legs)[number],
        lifted?: (height: number) => IAutoMovieMotionHumanEffectorGoal,
      ): Result | undefined =>
        retry(label, armOf(nominal.side, directed, path?.approach, path?.retreat, lifted)),
      pole,
      hand,
    );
    if (tilted !== undefined) return tilted;
  }
  let compact: Arm | undefined;
  for (const leg of legs) {
    compact = armOf(nominal.side, goal, leg.approach, leg.retreat);
    const closer: Result | undefined = retry(leg.label, compact);
    if (closer !== undefined) return closer;
  }
  if (elbow === undefined) return undefined;
  const alternate: Result | undefined = retry("alternate elbow", {
    ...nominal,
    elbow,
  });
  if (alternate !== undefined || compact === undefined) return alternate;
  return retry(legs[legs.length - 1]!.label + " with alternate elbow", {
    ...compact,
    elbow,
  });
}
