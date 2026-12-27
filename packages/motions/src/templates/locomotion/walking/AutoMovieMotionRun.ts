import type {
  AutoMovieBodySide,
  IAutoMovieStagingGroup,
} from "@automovie/interface";

import { runHelpers } from "../../../internal/locomotion/runHelpers";
import { bodyOf } from "../../../internal/statement/bodyOf";
import { RUN_TRUNK } from "../../../internal/whole-body/RUN_TRUNK";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import type { IAutoMovieMotionBody } from "../../IAutoMovieMotionBody";
import type { AutoMovieMotionWalk } from "./AutoMovieMotionWalk";

/**
 * A person who stands breaks into a run over stated footfalls, with a flight in every step.
 *
 * Step `n`, counted from 1, leaves the ground at `leaves<n>` and lands at `land<n>`, and the body
 * is over that foot at `mid<n>`. The parts of the run are open, so that a jump, a slide or a stop
 * can follow in the same course.
 */
export namespace AutoMovieMotionRun {
  /**
   * Half of the ranges through which the pelvis and the upper trunk turn about the upright in a run:
   * 10.64 degrees of men and 13.21 of women for the pelvis at the slow speed, and to each side 15.3 to
   * 21.5 degrees for the trunk. Both are to the side of the foot that lands next as the other one
   * leaves, and the pelvis hardly turns in the flight, as the curves of one runner show.
   */
  export const TRUNK: AutoMovieMotionWalk.ITrunk = RUN_TRUNK;

  /** One footfall. Places and degrees count from where the feet stood, to the left and ahead. */
  export interface IStep {
    readonly x?: number;
    readonly z: number;
    readonly turn?: number;

    /** Seconds for which the foot before it bears, and seconds in the air. */
    readonly stands: number;
    readonly flies: number;

    /** Which sides swing an arm along with this step, where they differ from the run. */
    readonly swings?: readonly AutoMovieBodySide[];

    /** How far the trunk turns on this step, where it differs from the run. `null`, no turn. */
    readonly trunk?: AutoMovieMotionWalk.ITrunk | null;
  }

  /** A run. */
  export interface IRun {
    /** Who runs. */
    readonly body: IAutoMovieMotionBody;
    readonly steps: readonly [IStep, ...IStep[]];

    readonly by: AutoMovieMotionWalk.IBy;

    /** The foot that goes first. The right one when absent. */
    readonly first?: AutoMovieBodySide;

    /** Seconds in which the hips go ahead before the first foot leaves. 0.6 when absent. */
    readonly leans?: number;

    /** Legs by which the swinging foot is up as it passes the other one. */
    readonly lifts?: number;

    /** Which sides swing an arm along with a step. Both do when absent. */
    readonly swings?: readonly AutoMovieBodySide[];

    /**
     * How far the trunk turns. As a foot leaves, the chest is ahead on its side, and the pelvis has
     * turned to the side of the other foot, which it keeps until that one lands. Not turned when
     * absent or `null`; pass {@link TRUNK} for the measured means. The head goes along, unless a
     * look holds it.
     */
    readonly trunk?: AutoMovieMotionWalk.ITrunk | null;

    /** Whether the heels come down at a landing too. They do when absent, and stay up in a sprint. The feet from which the run starts bear on their heels until the lean either way. */
    readonly heels?: boolean;
  }

  /** Run. The act ends in the last landing, on which the foot stays. */
  export function run(
    { id, location, from, until, stood = from, ...way }: IRun & IAutoMovieMotionStart & Partial<AutoMovieMotionWalk.IStood>,
  ): IAutoMovieStagingGroup {
    const { beats: [first, ...others], contacts, on } = runHelpers.parts({
      ...way,
      stood,
    });
    return AutoMovieMotionPassage.course({
      id,
      location,
      from,
      ...(until === undefined ? {} : { until }),
      beats: [first!, ...others],
      contacts: [...contacts, ...on(null)],
      balanced: [{ bodies: [bodyOf.id(way.body)], from: "begin", to: "leans" }],
    });
  }

  /** Run and stop, where the author makes the last steps slow. The body stands at `stands`. */
  export function runAndStop(
    { id, location, from, until, stood = from, ...way }: IRun & IAutoMovieMotionStart & Partial<AutoMovieMotionWalk.IStood>,
  ): IAutoMovieStagingGroup {
    const { beats: [first, ...others], contacts, halt } = runHelpers.parts({
      ...way,
      stood,
    });
    return AutoMovieMotionPassage.course({
      id,
      location,
      from,
      ...(until === undefined ? {} : { until }),
      beats: [first!, ...others, ...halt.beats],
      contacts: [...contacts, ...halt.contacts],
      balanced: [
        { bodies: [bodyOf.id(way.body)], from: "begin", to: "leans" },
        ...halt.balanced,
      ],
    });
  }

  /** Seconds of the stop after it. */
  export const HALT: number = 1;
}
