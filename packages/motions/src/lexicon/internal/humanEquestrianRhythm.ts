import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type { IAutoMovieMotionHumanRide } from "@automovie/interface";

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
