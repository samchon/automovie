import { AutoMovieEngineMotionSampling } from "@automovie/engine";

import type { IHumanEquestrianRhythmJump } from "./IHumanEquestrianRhythmJump";

/**
 * Prepare the two-point rise: approached smoothly, held in flight, settled
 * after the landing.
 * Parameter jump: The jump, if any.
 * Returns: The reader of 0 to 1, from ride seconds.
 */
export function prepareHumanEquestrianRhythmJumping(
  jump: IHumanEquestrianRhythmJump | undefined,
): (t: number) => number {
  if (jump === undefined) return (): number => 0;
  const [approach, takeoff, landing, recovery]: IHumanEquestrianRhythmJump = jump;
  const up: number = takeoff - approach;
  const down: number = recovery - landing;
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): number => {
    if (t <= approach || t >= recovery) return 0;
    if (t < takeoff) return share((t - approach) / up);
    if (t > landing) return share((recovery - t) / down);
    return 1;
  };
}
