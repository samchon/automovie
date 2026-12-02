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
 * Parameter fixed: The jump and the look on the ride clock.
 * Returns: The saddle pitch and roll, degrees, the two-point rise, the flight's
 * fold and the look's turn, each 0 to 1 but the angles.
 */
export function prepareHumanEquestrianRhythm(
  fixed: humanEquestrianRhythm.IFixed,
): (input: humanEquestrianRhythm.IInput) => humanEquestrianRhythm.IResponse {
  const { jump, look } = fixed;
  const rise: (t: number) => number =
    humanEquestrianRhythm.prepareJumping(jump);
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
    input: humanEquestrianRhythm.IInput,
  ): humanEquestrianRhythm.IResponse => {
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

/*
 * The equestrian rhythm.
 */
export namespace humanEquestrianRhythm {
  /*
   * A jump's approach, takeoff, landing and recovery, ride seconds, in order.
   */
  export type Jump = readonly [number, number, number, number];

  /*
   * The pitch and roll of a saddle at a stride instant, degrees.
   */
  export interface IStride {
    pitch: number;
    roll: number;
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
     * The stride under way, if any.
     */
    stride?: IStride;
  }

  /* Prepare the saddle response from the gait and its lead. */
  export function prepareStride(
    gait: IAutoMovieMotionHumanRide.IEquestrianStride["gait"],
    lead: IAutoMovieMotionHumanRide.IEquestrianStride["lead"],
  ): (phase: number, weight: number) => IStride {
    const rocking: boolean = gait === "canter" || gait === "gallop";
    const frequency: number = rocking ? 1 : 2;
    const pitch: number = gait === "walk" ? 1.5 : 2.5;
    const sign: number = lead === "right" ? -1 : 1;
    const roll: (cycle: number, weight: number, shape: number) => number = rocking
      ? (cycle, weight, shape): number => sign * weight * Math.sin(cycle) * shape
      : (): number => 0;
    return (phase: number, weight: number): IStride => {
      const cycle: number = phase * 2 * Math.PI;
      const shape: number = 1 - Math.cos(cycle);
      return {
        pitch: weight * Math.sin(frequency * cycle) * shape * pitch,
        roll: roll(cycle, weight, shape),
      };
    };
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
    const intervals: readonly ((t: number) => number)[] = touchdowns.slice(1).map(
      (end: number, index: number): ((t: number) => number) => {
        const start: number = touchdowns[index]!;
        const length: number = end - start;
        return (t: number): number => (t - start) / length;
      },
    );
    return (t: number): number => {
      if (t <= touchdowns[0]! || t >= touchdowns[last]!) return 0;
      return intervals[segment(t)]!(t);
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
