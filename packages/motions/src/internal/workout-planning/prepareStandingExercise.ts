import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanExercise,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IStandingExerciseRow } from "./standing-exercise/IStandingExerciseRow";
import type { IStandingExerciseTempo } from "./standing-exercise/IStandingExerciseTempo";
import { STANDING_EXERCISE_TEMPI } from "./standing-exercise/STANDING_EXERCISE_TEMPI";
import { standingExerciseHighKnees } from "./standing-exercise/standingExerciseHighKnees";
import { standingExerciseJumpingJack } from "./standing-exercise/standingExerciseJumpingJack";
import { standingExerciseLunge } from "./standing-exercise/standingExerciseLunge";
import { standingExerciseSquat } from "./standing-exercise/standingExerciseSquat";
import { STANDING_WORKOUT_CUTS } from "./standing-workout/STANDING_WORKOUT_CUTS";
import { varyStandingWorkoutSteps } from "./standing-workout/varyStandingWorkoutSteps";

/**
 * Plan a standing bodyweight exercise counted in repetitions
 * (`IAutoMovieMotionHumanExercise`).
 *
 * Each kind is a row of keyed postures and foot supports on the one support
 * fit (`AutoMovieMotionHumanBase.support`), repeated by
 * `AutoMovieMotionHumanPhases.repeat`: the squat over both planted feet, the
 * lunge stepping its lead foot out and back over the trailing foot's ball,
 * high knees raising alternate knees over the standing foot, and the
 * jumping jack's flights apart and together. Each moving span is its own
 * trial of the performer's timing, a novice's less regular than an elite's.
 *
 * @param context The standing entry and the exercise.
 * @returns The prepared repetitions.
 * @throws {AutoMovieMotionHumanRefusal} `base` on a nonstanding or unplanted
 *   entry, and `parameter` on a count that is not a positive whole number or
 *   a negative tempo span.
 */
export function prepareStandingExercise(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanExercise.IParams>,
): IAutoMovieMotionHumanPrepared {
  AutoMovieMotionHumanEntry.base(context, ["standing"]);
  AutoMovieMotionHumanEntry.planted(context);
  const { params } = context;
  const count: number = AutoMovieMotionHumanRefusal.Bound.integer(
    "count",
    params.count ?? 3,
  );
  const pace: IStandingExerciseTempo = STANDING_EXERCISE_TEMPI[params.kind];
  const tempo: IAutoMovieMotionHumanExercise.ITempo = params.tempo ?? pace.tempo;
  for (const [axis, value] of Object.entries(tempo))
    AutoMovieMotionHumanRefusal.Bound.least(`tempo.${axis}`, value, 0, "s");
  const counted: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanExercise.IParams> =
    { ...context, params: { ...params, count } };
  const row: IStandingExerciseRow = ROWS[params.kind](counted, tempo, pace.top);
  const { phases, keys }: IAutoMovieMotionHumanPhases.IRepeated<IAutoMovieMotionHumanExerciseKey.IKey> =
    AutoMovieMotionHumanPhases.repeat(context, {
      enter: { name: "enter", length: 0 },
      count,
      steps: varyStandingWorkoutSteps(params.kind, row.steps),
      // A row with no pause on top lands its last foot as its last
      // repetition ends, so the act stands one more concentric span on both
      // feet and ends borne.
      ...(pace.top > 0
        ? {}
        : { release: { name: "settle", length: tempo.concentricDuration, still: true } }),
      end: "relax",
      ...(params.manner === undefined ? {} : { manner: params.manner }),
    });
  const alternate: IStandingExerciseRow["alternate"] = row.alternate;
  // The cues of the even repetitions, where an alternating row mirrors.
  const even: ReadonlySet<string> = new Set(
    Array.from({ length: Math.floor(count / 2) }, (_, i: number) => 2 * (i + 1))
      .flatMap((n: number): string[] =>
        row.steps.flatMap(({ leave, arrive }): string[] => [`${leave}${n}`, `${arrive}${n}`]),
      ),
  );
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.support(context, {
      phases,
      // A foot that leaves its place as the act opens, or regains it as the
      // next repetition leaves, bears there for no time.
      contacts: row.contacts.filter(
        ({ start = "start", end = "end" }: IAutoMovieMotionHumanBase.ISupportContact<string>): boolean =>
          phases.time(end) > phases.time(start),
      ),
      keys: keys.map(
        ({ time, value }): IAutoMovieMotionHumanBase.ISupportKey<string> => ({
          time,
          // An alternating row reaches its mirrored key on even repetitions.
          posture:
            alternate !== undefined && even.has(time)
              ? alternate(value)
              : value,
          stop: true,
        }),
      ),
      balance: row.balance,
      ends: "standing",
    }),
    family: "exercise",
    parts: [],
    interrupts: {
      ...STANDING_WORKOUT_CUTS,
      exercise: STANDING_WORKOUT_CUTS.stand!,
    },
  });
}

/** Each kind's row. */
const ROWS: Readonly<
  Record<
    IAutoMovieMotionHumanExercise.Kind,
    (
      context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanExercise.IParams>,
      tempo: IAutoMovieMotionHumanExercise.ITempo,
      top: number,
    ) => IStandingExerciseRow
  >
> = {
  squat: standingExerciseSquat,
  lunge: standingExerciseLunge,
  highKnees: standingExerciseHighKnees,
  jumpingJack: standingExerciseJumpingJack,
};
