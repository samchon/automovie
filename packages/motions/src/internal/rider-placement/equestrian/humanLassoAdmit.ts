import type { IAutoMovieMotionHumanLasso } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * Admit a lasso's parameters: a whole number of swings from one, a flight of
 * some length (0.8 s by default), and a dally of a whole number of turns from
 * one.
 * Parameter params: The lasso's swings, flight and dally.
 * Returns: The flight's seconds.
 * When the swings or the dally's turns are fewer than
 * one, or the flight has no length.
 */
export function humanLassoAdmit(
  params: Pick<IAutoMovieMotionHumanLasso, "swings" | "flight" | "dally">,
): number {
  if (params.swings < 1)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "swings",
      value: params.swings,
      feasible: null,
      reason: "a loop swings a whole number of turns from one",
      fix: "give a whole number of swings",
    });
  const flight: number = params.flight ?? 0.8;
  AutoMovieMotionHumanRefusal.Bound.above("flight", flight, 0, "s");
  if (params.dally !== undefined && params.dally.turns < 1)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "dally.turns",
      value: params.dally.turns,
      feasible: null,
      reason: "a dally wraps a whole number of turns from one",
      fix: "give a whole number of turns",
    });
  return flight;
}

export { HUMAN_LASSO_ADMIT_ELBOW } from "./HUMAN_LASSO_ADMIT_ELBOW";

export { humanLassoAdmitWristReach } from "./humanLassoAdmitWristReach";
