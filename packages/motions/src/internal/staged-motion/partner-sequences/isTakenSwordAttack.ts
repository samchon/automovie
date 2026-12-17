import type { IAutoMovieMotionHumanSword } from "@automovie/interface";

/**
 * Whether a parried attack's blade is taken by its parry (`IAttack.taken`),
 * so it has no return and ends where it was stopped; never a feint's.
 */
export function isTakenSwordAttack(
  params: IAutoMovieMotionHumanSword.IAttack,
): boolean {
  return (
    params.taken === true &&
    params.outcome === "parried" &&
    params.feint === undefined
  );
}
