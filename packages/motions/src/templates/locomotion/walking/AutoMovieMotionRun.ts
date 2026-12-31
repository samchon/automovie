import type {
  AutoMovieBodySide,
  IAutoMovieStagingGroup,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import { runHelpers } from "../../../internal/locomotion/runHelpers";
import { standingAt } from "../../../internal/locomotion/standingAt";
import { bodyOf } from "../../../internal/statement/bodyOf";
import type { IArm } from "../../../internal/whole-body/IArm";
import { RUN_TRUNK } from "../../../internal/whole-body/RUN_TRUNK";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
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

  /**
   * One footfall. Places and degrees count from where the feet stood, to the left and ahead. A drawn
   * place or turn has one value wherever the run uses that footfall.
   *
   * @template Quantity Plain numbers, or staging numbers that are drawn or read from a table.
   */
  export interface IStep<Quantity extends IAutoMovieStagingNumber = number> {
    readonly x?: Quantity;
    readonly z: Quantity;
    readonly turn?: Quantity;

    /**
     * Seconds for which the foot before it bears, and seconds in the air, more than 0. A drawn number
     * is drawn anew for each half of either, so a run can be uneven.
     */
    readonly stands: IAutoMovieStagingNumber;
    readonly flies: IAutoMovieStagingNumber;

    /** Which sides swing an arm along with this step, where they differ from the run. */
    readonly swings?: readonly AutoMovieBodySide[];

    /** How far the trunk turns on this step, where it differs from the run. `null`, no turn. */
    readonly trunk?: AutoMovieMotionWalk.ITrunk<Quantity> | null;
  }

  /** How the body runs, in legs of whoever does. */
  export interface IForm {
    /** When the hips have gone ahead and the first foot leaves, counted from the begin. */
    readonly leans: AutoMovieMotionWhen;

    /** By which the hips are higher and ahead by then, and higher over each foot that bears. Negative when lower. */
    readonly hips: {
      readonly leans: { readonly up: IAutoMovieStagingNumber; readonly ahead: IAutoMovieStagingNumber };
      readonly stands: IAutoMovieStagingNumber;
    };

    /** By which the swinging foot is up as it passes the other one, and ahead of it, negative when behind. */
    readonly lifts: IAutoMovieStagingNumber;
    readonly passes: IAutoMovieStagingNumber;

    /** By which the heel is over where it stood while the pads alone bear, in a run whose `heels` stay up. */
    readonly heelLift: IAutoMovieStagingNumber;

    /** Each arm as a foot leaves: that of this foot, which swings ahead, and the other one. Degrees by which it swings ahead at the shoulder and is bent at the elbow, and by which it is held to its side. */
    readonly arms: { readonly ahead: IArm<IAutoMovieStagingNumber>; readonly back: IArm<IAutoMovieStagingNumber> };
  }

  /**
   * A form for {@link IRun}, chosen and not measured. In less time than it leans, the two feet do not
   * bear hips that go a tenth of a leg ahead and stop there.
   */
  export const FORM = {
    leans: 0.6,
    hips: { leans: { up: -0.05, ahead: 0.1 }, stands: -0.06 },
    lifts: 0.32,
    passes: -0.16,
    heelLift: 0.16,
    arms: { ahead: [40, 90, 5], back: [-35, 85, 5] },
  } as const satisfies IForm;

  /** How a run stops behind its last landing. */
  export interface IHalt {
    /** When the hips are over the last foot, when the other foot is beside it and when the body stands with the chest straight over the hips, each counted from the one before. */
    readonly slows: AutoMovieMotionWhen;
    readonly closes: AutoMovieMotionWhen;
    readonly stands: AutoMovieMotionWhen;

    /** Legs by which the hips are higher as the other foot comes down, negative when lower. */
    readonly up: IAutoMovieStagingNumber;
  }

  /** A stop of one second, chosen and not measured. */
  export const HALT = { slows: 0.2, closes: 0.25, stands: 0.55, up: -0.02 } as const satisfies IHalt;

  /** A run. */
  export interface IRun extends IForm {
    /** Who runs. */
    readonly body: IAutoMovieMotionBody;
    readonly steps: readonly [IStep<IAutoMovieStagingNumber>, ...IStep<IAutoMovieStagingNumber>[]];

    readonly by: AutoMovieMotionWalk.IBy;

    /** The foot that goes first. */
    readonly first: AutoMovieBodySide;

    /** Which sides swing an arm along with a step. None leaves both arms unstated. */
    readonly swings: readonly AutoMovieBodySide[];

    /**
     * How far the trunk turns. As a foot leaves, the chest is ahead on its side, and the pelvis has
     * turned to the side of the other foot, which it keeps until that one lands. Not turned when
     * absent or `null`; pass {@link TRUNK} for the measured means. The head goes along, unless a
     * look holds it. A drawn turn has one value for all steps that do not state their own.
     */
    readonly trunk?: AutoMovieMotionWalk.ITrunk<IAutoMovieStagingNumber> | null;

    /** Whether the heels come down at a landing too. They stay up in a sprint. The feet from which the run starts bear on their heels until the lean either way. */
    readonly heels: boolean;
  }

  /** Run. The act ends in the last landing, on which the foot stays. */
  export function run(
    { id, location, from, until, stood, ...way }: IRun & IAutoMovieMotionStart & Partial<AutoMovieMotionWalk.IStood>,
  ): IAutoMovieStagingGroup {
    const { beats: [first, ...others], contacts, on } = runHelpers.parts({
      ...way,
      stood: standingAt(from, stood),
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

  /**
   * Run and stop, where the author makes the last steps slow. At `stands` both heels bear
   * even after a sprint, and the arms that swung on the last stride hang at the sides.
   */
  export function runAndStop(
    { id, location, from, until, stood, halt: stops, ...way }: IRun & IAutoMovieMotionStart & Partial<AutoMovieMotionWalk.IStood> & { readonly halt: IHalt },
  ): IAutoMovieStagingGroup {
    const { beats: [first, ...others], contacts, halted } = runHelpers.parts({
      ...way,
      stood: standingAt(from, stood),
    });
    const halt = halted(stops);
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
}
