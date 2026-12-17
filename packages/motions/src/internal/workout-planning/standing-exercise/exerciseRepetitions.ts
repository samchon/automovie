import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { workoutSeconds } from "../standing-workout/workoutSeconds";
import type { IExerciseBout, IExerciseBoutProps } from "./IExerciseBout";

type Posture = IAutoMovieMotionHumanBase.ISupportKey<string>["posture"];

/** One span of a repetition: a movement, the posture it reaches and its pause. */
export interface IExerciseSpan {
  /** The instant the movement starts. */
  leave: string;

  /** The instant the posture is reached. */
  arrive: string;

  /** Seconds of the movement. */
  seconds: number;

  /** Seconds the posture is held; none when absent. */
  hold?: number;

  /** The posture of each repetition, numbered from 1. */
  posture: (n: number) => Posture;
}

/** The two spans most exercises have: down, or open, and back. */
export function downAndUp(
  { tempo, top }: Pick<IExerciseBoutProps, "tempo" | "top">,
  bottom: (n: number) => Posture,
  stood: Posture,
): IExerciseSpan[] {
  return [
    {
      leave: "eccentricStart",
      arrive: "bottom",
      seconds: tempo.eccentricDuration,
      hold: tempo.bottomPauseDuration,
      posture: bottom,
    },
    {
      leave: "concentricStart",
      arrive: "top",
      seconds: tempo.concentricDuration,
      hold: top,
      posture: () => stood,
    },
  ];
}

/** Number the spans of every repetition and key the postures they reach. */
export function exerciseRepetitions(
  { count, kind }: Pick<IExerciseBoutProps, "count" | "kind">,
  spans: readonly IExerciseSpan[],
  after: string = "relax",
): Pick<IExerciseBout, "phases"> & {
  keys: IAutoMovieMotionHumanBase.ISupportKey<string>[];
} {
  const numbered: readonly (IExerciseSpan & { n: number })[] =
    repetitionsOf(count).flatMap((n) => spans.map((span) => ({ ...span, n })));
  return {
    phases: numbered.flatMap(
      ({ n, leave, arrive, seconds, hold = 0 }): IAutoMovieMotionHumanPhases.IPhase<string>[] => [
        { name: `${leave}${n}`, length: workoutSeconds(kind, leave, seconds) },
        { name: `${arrive}${n}`, length: hold, still: true },
      ],
    ),
    keys: numbered.flatMap(({ n, arrive, hold = 0, posture }, index) => {
      const next: (typeof numbered)[number] | undefined = numbered[index + 1];
      const key: Omit<IAutoMovieMotionHumanBase.ISupportKey<string>, "time"> = {
        posture: posture(n),
        stop: true,
      };
      return [
        { ...key, time: `${arrive}${n}` },
        ...(hold === 0
          ? []
          : [
              {
                ...key,
                time: next === undefined ? after : `${next.leave}${next.n}`,
              },
            ]),
      ];
    }),
  };
}

/** The repetitions by number, from 1. */
export function repetitionsOf(count: number): number[] {
  return Array.from({ length: count }, (_, index) => index + 1);
}
