import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanCrossAnkleOverKnee,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSeatedHeelBounce,
  IAutoMovieMotionHumanSit,
  IAutoMovieResult,
} from "@automovie/interface";

import { everydaySit } from "../../../internal/everyday/everydaySit";
import { seatedAnkleCross } from "../../../internal/seated-transitions/seatedAnkleCross";
import { seatedHeelBounce as seatedTransitionsHeelBounce } from "../../../internal/seated-transitions/seatedHeelBounce";
import { seatedRise } from "../../../internal/seated-transitions/seatedRise";
import { seatedShift } from "../../../internal/seated-transitions/seatedShift";

/**
 * Sit, rise or move along a seat.
 *
 * Composition guide for seated posture continuity:
 *
 * - Staying seated across beats: {@link sit} and {@link sitCarried} publish
 *   `seatContact` and `seated` and leave the performer seated. Chain
 *   {@link shift}, {@link crossAnkleOverKnee}, {@link seatedHeelBounce},
 *   `AutoMovieMotionHumanRest.rest`, `AutoMovieMotionHumanEveryday.look`, or
 *   `AutoMovieMotionHumanEveryday.gesture` directly after `seated`. Each keeps
 *   the seat and foot supports.
 * - Cutting out of seated actions: cut from `seatContact` into {@link rise} or
 *   another {@link shift}, and cut from `footDown` ({@link crossAnkleOverKnee})
 *   or `heelDown` ({@link seatedHeelBounce}) to keep seated fidgets flowing
 *   without dead pauses.
 * - Rising into motion: cut from `standing` after {@link rise} directly into
 *   locomotion or an active stance rather than inserting a bare neutral
 *   `AutoMovieMotionHumanEveryday.stand`.
 */
export namespace AutoMovieMotionHumanSeatedTransitions {
  /** A seated rise with named cue seconds. */
  export interface IRise {
    /** The second the seat stops bearing. */
    seatOff: number;

    /** The second standing is established. */
    standing: number;

    /** The whole action's seconds, including any hold in standing. */
    seconds: number;

    /** The hands push from the thighs when no surface is specified. */
    push?: "thighs" | "armrests";
  }

  /**
   * A shift along the current seat. Each second the author leaves out is the one
   * this body needs for the distance.
   */
  export interface IShift extends Omit<
    IAutoMovieMotionHumanBase.IScoot,
    "phases" | "times"
  > {
    /** The second the hips have unweighted. */
    seatOff?: number;

    /** The second the hips reseat. */
    seatContact?: number;

    /** The whole action's seconds, including any hold on the seat. */
    seconds?: number;
  }

  /**
   * Lowers the performer onto a chair, bench or stool and holds the seat.
   *
   * `seatContact` begins seat bearing. It closes the cut to `stand` and opens the
   * cut to `rise`. `seated` opens the cut to `shift`.
   *
   * @param context The entered performer, seat and seated posture options.
   * @returns The prepared sitting down, which ends seated.
   * @mechanics delegated
   */
  export function sit(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSit.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return everydaySit(context);
  }

  /**
   * Mounts a high or astride seat, including a seat on a moving carrier.
   *
   * Supply the seat at its action-entry position and name the carrier in
   * `seat.carrier` when it owns the seat. Seat bearing follows that carrier
   * from `seatContact`. The cuts are those of {@link sit}.
   *
   * @param context The performer, seat, optional carrier and seated hold.
   * @returns The prepared mount, which ends seated.
   * @mechanics delegated
   */
  export function sitCarried(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSit.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return everydaySit(context);
  }

  /**
   * Rise from a stationary seat onto the grounded feet.
   *
   * `seatOff` releases the seat and `standing` is decisive. The planted
   * stance can pass into a stand or walk from `standing`.
   *
   * @param context The seated entry, push preference and authored seconds.
   * @returns The prepared rise, which ends standing.
   * @mechanics delegated
   */
  export function rise(
    context: IAutoMovieMotionHumanActionContext<IRise>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return seatedRise(context);
  }

  /**
   * Shift one place along the current stationary seat.
   *
   * The decisive `seatContact` opens a cut into another shift or a rise.
   *
   * @param context The seated entry, shift direction and any authored seconds.
   * @returns The prepared shift, which ends seated.
   * @mechanics delegated
   */
  export function shift(
    context: IAutoMovieMotionHumanActionContext<IShift>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return seatedShift(context);
  }

  /**
   * Rest one ankle across the other knee and return it to the floor.
   *
   * Start seated with both feet on the ground. The seat and the opposite foot
   * keep their supports. `ankleContact` begins the hold, `ankleRelease` starts
   * the return, and `footDown` opens the cuts into a rise or a repeat.
   *
   * @param context The seated entry, raised side and authored hold seconds.
   * @returns The prepared cross and return, which ends on the entered seat.
   * @mechanics delegated
   */
  export function crossAnkleOverKnee(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrossAnkleOverKnee>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return seatedAnkleCross(context);
  }

  /**
   * Raise and return the heel for a stated number of beats while seated.
   *
   * Enter on a stationary seat with both feet planted. The moving foot rocks
   * about its planted ball, and the other foot stays down. `heelPeak` marks the
   * first peak and `heelDown` enables the cuts into a rise or another set of
   * beats.
   *
   * @param context The seated entry, foot, count, cadence and rocker angle.
   * @returns The prepared beats over the held seat and feet.
   * @mechanics delegated
   */
  export function seatedHeelBounce(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSeatedHeelBounce>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return seatedTransitionsHeelBounce(context);
  }
}
