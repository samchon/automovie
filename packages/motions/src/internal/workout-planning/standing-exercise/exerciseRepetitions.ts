import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { workoutSeconds } from "../standing-workout/workoutSeconds";
import type { IExerciseBout } from "./IExerciseBout";
import type { IExerciseBoutProps } from "./IExerciseBoutProps";
import type { IExerciseSpan } from "./IExerciseSpan";
import { repetitionsOf } from "./repetitionsOf";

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
      ({ n, leave, arrive, seconds, share, hold = 0 }): IAutoMovieMotionHumanPhases.IPhase<string>[] => [
        { name: `${leave}${n}`, length: workoutSeconds(kind, leave, seconds, share) },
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
