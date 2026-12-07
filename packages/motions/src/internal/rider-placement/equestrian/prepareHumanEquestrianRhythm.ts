import { AutoMovieEngineMotionSampling } from "@automovie/engine";

import type { IHumanEquestrianRhythmFixed } from "./IHumanEquestrianRhythmFixed";
import type { IHumanEquestrianRhythmInput } from "./IHumanEquestrianRhythmInput";
import type { IHumanEquestrianRhythmResponse } from "./IHumanEquestrianRhythmResponse";
import { prepareHumanEquestrianRhythmJumping } from "./prepareHumanEquestrianRhythmJumping";

/**
 * A rider's response to the horse at a second of an equestrian ride. Collected
 * walk and trot pitch the pelvis against the saddle in early stance, twice a
 * stride, 1.5 and 2.5 degrees (Byström et al., PMID 20525053 and 19469236);
 * canter and gallop rock once a stride and roll toward the lead, at the
 * canter's amplitudes; all fade in and out over the ride's ends. A jump rises
 * to the two-point seat over the approach, holds it in flight (last hind
 * liftoff to first fore landing, Clayton 1989) and settles over the recovery;
 * the trunk folds most at mid-flight. A look back turns on a minimum-jerk share
 * to its peak and back.
 * Parameter fixed: The jump and the look on the ride clock.
 * Returns: The saddle pitch and roll, degrees, the two-point rise, the flight's
 * fold and the look's turn, each 0 to 1 but the angles.
 */
export function prepareHumanEquestrianRhythm(
  fixed: IHumanEquestrianRhythmFixed,
): (input: IHumanEquestrianRhythmInput) => IHumanEquestrianRhythmResponse {
  const { jump, look } = fixed;
  const rise: (t: number) => number =
    prepareHumanEquestrianRhythmJumping(jump);
  let airborne: (t: number) => number = (): number => 0;
  if (jump !== undefined) {
    const takeoff: number = jump[1];
    const landing: number = jump[2];
    const flight: number = landing - takeoff;
    airborne = (t: number): number => t > takeoff && t < landing
      ? Math.sin(Math.PI * ((t - takeoff) / flight)) ** 2
      : 0;
  }
  let turn: (t: number) => number = (): number => 0;
  if (look !== undefined) {
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    turn = (t: number): number =>
      share(1 - Math.min(1, Math.abs(t - look.peak) / look.half));
  }
  return (
    input: IHumanEquestrianRhythmInput,
  ): IHumanEquestrianRhythmResponse => {
    const { t, stride } = input;
    return {
      pitch: stride?.pitch ?? 0,
      roll: stride?.roll ?? 0,
      rise: rise(t),
      airborne: airborne(t),
      turn: turn(t),
    };
  };
}
