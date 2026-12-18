import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanApproach,
  IAutoMovieMotionHumanGait,
  IAutoMovieMotionHumanLexiconPursuitParams,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRun,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieResult,
} from "@automovie/interface";

import { performTravel } from "../../../internal/gait-actions/performTravel";
import { declareWalk } from "../../../internal/locomotion/declareWalk";
import { HUMAN_GAIT_CONFRONT } from "../../../internal/locomotion/HUMAN_GAIT_CONFRONT";
import { HUMAN_GAIT_ESCORT } from "../../../internal/locomotion/HUMAN_GAIT_ESCORT";
import { HUMAN_GAIT_FOLLOW } from "../../../internal/locomotion/HUMAN_GAIT_FOLLOW";
import { HUMAN_GAIT_HURRY } from "../../../internal/locomotion/HUMAN_GAIT_HURRY";
import { HUMAN_GAIT_SNEAK } from "../../../internal/locomotion/HUMAN_GAIT_SNEAK";
import { HUMAN_GAIT_STROLL } from "../../../internal/locomotion/HUMAN_GAIT_STROLL";
import { HUMAN_GAIT_SWAGGER } from "../../../internal/locomotion/HUMAN_GAIT_SWAGGER";
import { HUMAN_GAIT_TRUDGE } from "../../../internal/locomotion/HUMAN_GAIT_TRUDGE";
import { RUN_INTERRUPTS } from "../../../internal/locomotion/RUN_INTERRUPTS";
import { walkCuts } from "../../../internal/locomotion/walkCuts";
import { AutoMovieMotionHumanStep } from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";

/**
 * Going somewhere on foot.
 *
 * Every gait lasts as long as its route and is decisive at `arrive`, where the
 * body stands. It publishes `leftToeOff1`, `leftHeelStrike1` and on for each
 * foot and `lastFootfall` at the closing step. The trunk, head, arms and hands
 * are free for overlays on the way.
 */
export namespace AutoMovieMotionHumanGait {
  /** The route and optional carriage controls left open by a stride row. */
  export type IStrideRow = Omit<
    IAutoMovieMotionHumanWalkParams,
    "pace" | "stride" | "armSwing"
  >;

  /** The route and optional stride left open by a carriage row. */
  export type ICarriageRow = Omit<
    IAutoMovieMotionHumanWalkParams,
    "pace" | "armSwing" | "elbows"
  >;

  /** The route and style left open by a running pace row. */
  export type IRunRow = Omit<IAutoMovieMotionHumanRun.IParams, "pace">;

  /**
   * Travel in short, slow steps with the heels raised over the forefeet.
   *
   * The heels stay 14.7 degrees up, the mean foot inclination at a toe-first
   * contact (Vette et al. 2018), through every stance and at the arrival, as
   * healthy people walking on their toes keep them (De Pieri et al. 2022). The
   * speed, the step and the arms are the sneak's, provisional.
   *
   * @param context The route, the facing and the carriage.
   * @returns The prepared walk.
   * @see https://pubmed.ncbi.nlm.nih.gov/30326414/
   * @see https://doi.org/10.3389/fbioe.2022.810560
   * @mechanics delegated
   */
  export function tiptoe(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGait.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return performTravel(
      context,
      declareWalk({
        ...context.params,
        stride: HUMAN_GAIT_SNEAK.step,
        gait: {
          froude: HUMAN_GAIT_SNEAK.froude,
          arms: HUMAN_GAIT_SNEAK.arms,
          heels: 14.7,
        },
      }),
      walkCuts,
    );
  }

  /**
   * Walk at the slow pace with slightly shortened steps and a smaller arm swing.
   *
   * @param context The route and the remaining walk options.
   * @returns The {@link walk}, its stride 0.9 and arm swing 0.8, provisional.
   * @mechanics delegated
   */
  export function stroll(
    context: IAutoMovieMotionHumanActionContext<IStrideRow>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return walk({
      ...context,
      params: { ...context.params, ...HUMAN_GAIT_STROLL },
    });
  }

  /**
   * Walk briskly with longer steps and larger arm swings.
   *
   * @param context The route and the remaining walk options.
   * @returns The fast {@link walk}, its stride 1.1 and arm swing 1.3, provisional.
   * @mechanics delegated
   */
  export function hurry(
    context: IAutoMovieMotionHumanActionContext<IStrideRow>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return walk({
      ...context,
      params: { ...context.params, ...HUMAN_GAIT_HURRY },
    });
  }

  /**
   * Walk at the slow pace with short steps and small arm swings.
   *
   * @param context The route and the remaining walk options.
   * @returns The {@link walk}, its stride 0.8 and arm swing 0.4, provisional.
   * @mechanics delegated
   */
  export function trudge(
    context: IAutoMovieMotionHumanActionContext<IStrideRow>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return walk({
      ...context,
      params: { ...context.params, ...HUMAN_GAIT_TRUDGE },
    });
  }

  /**
   * Walk at the normal pace with larger arm swings and the elbows held out.
   *
   * @param context The route and the remaining walk options.
   * @returns The {@link walk}, its arm swing 1.5 and elbows 20 degrees out,
   *   provisional.
   * @mechanics delegated
   */
  export function swagger(
    context: IAutoMovieMotionHumanActionContext<ICarriageRow>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return walk({
      ...context,
      params: { ...context.params, ...HUMAN_GAIT_SWAGGER },
    });
  }

  /**
   * Run at an easy pace held for a long way.
   *
   * @param context The route and the remaining run options.
   * @returns The {@link run} at the jog's pace.
   * @mechanics delegated
   */
  export function jog(
    context: IAutoMovieMotionHumanActionContext<IRunRow>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return run({ ...context, params: { ...context.params, pace: "jog" } });
  }

  /**
   * Run at full effort.
   *
   * @param context The route and the remaining run options.
   * @returns The {@link run} at the sprint's pace.
   * @mechanics delegated
   */
  export function sprint(
    context: IAutoMovieMotionHumanActionContext<IRunRow>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return run({ ...context, params: { ...context.params, pace: "sprint" } });
  }

  /**
   * Run to a floor point, with a flight between foot plants.
   *
   * A walk, run, jump or dunk can take over at any step; a stand follows the last
   * footfall.
   *
   * @param context The destination, the pace and the style.
   * @returns The prepared run.
   * @mechanics delegated
   */
  export function run(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRun.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return performTravel(
      context,
      declareWalk({ ...context.params, pace: context.params.pace ?? "run" }),
      RUN_INTERRUPTS,
    );
  }

  /**
   * Walk up to a person, a prop or a point and stop short of it, facing it.
   *
   * Standing actions can take over at the last footfall.
   *
   * @param context The target, the gap and the route options.
   * @returns The prepared approach.
   * @mechanics delegated
   */
  export function approach(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanApproach.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return performTravel(
      context,
      AutoMovieMotionHumanStep.approach(context.params),
      walkCuts,
    );
  }

  /**
   * Follow a person from behind at social distance, matching their pace.
   *
   * Compose the person before the performer who follows them.
   *
   * @param context The person and the remaining approach options.
   * @returns The {@link approach} from behind.
   * @mechanics delegated
   */
  export function follow(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconPursuitParams["follow"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return approach({
      ...context,
      params: { ...context.params, ...HUMAN_GAIT_FOLLOW },
    });
  }

  /**
   * Walk to a person's left side at personal distance, matching their pace.
   *
   * Compose the person before the performer who escorts them.
   *
   * @param context The person and the remaining approach options.
   * @returns The {@link approach} from the left.
   * @mechanics delegated
   */
  export function escort(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconPursuitParams["escort"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return approach({
      ...context,
      params: { ...context.params, ...HUMAN_GAIT_ESCORT },
    });
  }

  /**
   * Walk up to a person and stop in front of them, face to face.
   *
   * @param context The person and the remaining approach options.
   * @returns The {@link approach} from the front.
   * @mechanics delegated
   */
  export function confront(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconPursuitParams["confront"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return approach({
      ...context,
      params: { ...context.params, ...HUMAN_GAIT_CONFRONT },
    });
  }

  /**
   * Walk to a floor point in whole steps, ending with the feet side by side.
   *
   * For a drunk wander, combine a slow pace, a wide `width`, a large
   * `unevenness` and a weaving `via`. Another walk, a run, an approach or a jump
   * can take over at any step.
   *
   * @param context The destination, the points passed, the pace, the facing and
   *   the carriage.
   * @returns The prepared walk.
   * @mechanics delegated
   */
  export function walk(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWalkParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return performTravel(
      context,
      AutoMovieMotionHumanStep.prepareWalk(context.params),
      walkCuts,
    );
  }
}
