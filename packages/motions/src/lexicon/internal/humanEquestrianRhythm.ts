import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type { IAutoMovieMotionHumanRide } from "@automovie/interface";

/*
 * A rider's response to the horse at a second of an equestrian ride. Collected
 * walk and trot pitch the pelvis against the saddle in early stance, twice a
 * stride, 1.5 and 2.5 degrees (Byström et al., PMID 20525053 and 19469236);
 * canter and gallop rock once a stride and roll toward the lead, at the
 * canter's amplitudes; all fade in and out over the ride's ends. A jump rises
 * to the two-point seat over the approach, holds it in flight (last hind
 * liftoff to first fore landing, Clayton 1989) and settles over the recovery;
 * the trunk folds most at mid-flight. A look back turns on a minimum-jerk share
 * to its peak and back.
 * Parameter input: The stride's gait and phase, the fade's weight, the jump and the
 * look, at a ride second.
 * Returns: The saddle pitch and roll, degrees, the two-point rise, the flight's
 * fold and the look's turn, each 0 to 1 but the angles.
 */
export function prepareHumanEquestrianRhythm(
  fixed: humanEquestrianRhythm.IFixed,
): (input: humanEquestrianRhythm.IInput) => humanEquestrianRhythm.IResponse {
  const { jump, look } = fixed;
  const rise: (t: number) => number =
    humanEquestrianRhythm.prepareJumping(jump);
  const turning: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const takeoff: number = jump === undefined ? 0 : jump[1];
  const flight: number = jump === undefined ? 0 : jump[2] - jump[1];
  return (
    input: humanEquestrianRhythm.IInput,
  ): humanEquestrianRhythm.IResponse => {
    const { t, active, stride } = input;
    const cycle: number = (stride?.phase ?? 0) * 2 * Math.PI;
    const rocking: boolean =
      stride?.gait === "canter" || stride?.gait === "gallop";
    return {
      pitch:
        stride === undefined
          ? 0
          : active *
            Math.sin(rocking ? cycle : 2 * cycle) *
            (1 - Math.cos(cycle)) *
            (stride.gait === "walk" ? 1.5 : 2.5),
      roll: rocking
        ? (stride!.lead === "right" ? -1 : 1) *
          active *
          Math.sin(cycle) *
          (1 - Math.cos(cycle))
        : 0,
      rise: rise(t),
      airborne:
        jump !== undefined && t > jump[1] && t < jump[2]
          ? Math.sin(Math.PI * ((t - takeoff) / flight)) ** 2
          : 0,
      turn:
        look === undefined
          ? 0
          : turning.share(
              1 - Math.min(1, Math.abs(t - look.peak) / look.half),
            ),
    };
  };
}

/*
 * The equestrian rhythm.
 */
export namespace humanEquestrianRhythm {
  /*
   * A jump's approach, takeoff, landing and recovery, ride seconds, in order.
   */
  export type Jump = readonly [number, number, number, number];

  /*
   * A stride's gait and how far through it the ride is.
   */
  export interface IStride {
    /*
     * The gait.
     */
    gait: IAutoMovieMotionHumanRide.IEquestrianStride["gait"];

    /*
     * The canter's or gallop's lead.
     */
    lead?: IAutoMovieMotionHumanRide.IEquestrianStride["lead"];

    /*
     * The phase between two touchdowns, 0 to 1.
     */
    phase: number;
  }

  /*
   * A look back over a shoulder.
   */
  export interface ILook {
    /*
     * Ride seconds of the greatest turn.
     */
    peak: number;

    /*
     * Half the turn's seconds.
     */
    half: number;
  }

  /*
   * What the rhythm reads of the ride before any second.
   */
  export interface IFixed {
    /*
     * The jump, if any.
     */
    jump?: Jump;

    /*
     * The look back, if any.
     */
    look?: ILook;
  }

  /*
   * What the rhythm reads at a second.
   */
  export interface IInput {
    /*
     * Ride seconds.
     */
    t: number;

    /*
     * The gait response's fade weight, 0 to 1.
     */
    active: number;

    /*
     * The stride under way, if any.
     */
    stride?: IStride;
  }

  /*
   * The rider's response.
   */
  export interface IResponse {
    /*
     * The saddle's pitch, degrees.
     */
    pitch: number;

    /*
     * The saddle's roll, degrees.
     */
    roll: number;

    /*
     * The two-point rise, 0 to 1.
     */
    rise: number;

    /*
     * The flight's fold, 0 to 1.
     */
    airborne: number;

    /*
     * The look's turn, 0 to 1.
     */
    turn: number;
  }

  /*
   * Prepare the phase between adjacent touchdowns, at rest outside the track.
   * Parameter touchdowns: The touchdowns, ride seconds, increasing.
   * Returns: The reader of 0 to 1, from ride seconds.
   */
  export function preparePhase(
    touchdowns: readonly number[],
  ): (t: number) => number {
    const last: number = touchdowns.length - 1;
    if (last < 1) return (): number => 0;
    const segment: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareSegment(
        touchdowns.length,
        (index: number): number => touchdowns[index]!,
        "next",
      );
    return (t: number): number => {
      if (t <= touchdowns[0]! || t >= touchdowns[last]!) return 0;
      const low: number = segment(t);
      return (
        (t - touchdowns[low]!) / (touchdowns[low + 1]! - touchdowns[low]!)
      );
    };
  }

  /*
   * Prepare the two-point rise: approached smoothly, held in flight, settled
   * after the landing.
   * Parameter jump: The jump, if any.
   * Returns: The reader of 0 to 1, from ride seconds.
   */
  export function prepareJumping(
    jump: Jump | undefined,
  ): (t: number) => number {
    if (jump === undefined) return (): number => 0;
    const [approach, takeoff, landing, recovery]: Jump = jump;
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
}
