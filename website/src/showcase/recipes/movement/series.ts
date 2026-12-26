import { AutoMovieMotionExercise } from "@automovie/motions";

import { START, mark } from "../../catalog/stage";

/** Each exercise returns to standing before the next takes over its contacts. */
export function series(body: string, kinds: readonly AutoMovieMotionExercise.Kind[]) {
  return kinds.map((kind, index) =>
    AutoMovieMotionExercise.exercise({
      id: kind, kind, body, side: "left", still: 0.36, count: 1, stood: START,
      from: index === 0 ? START : mark(kinds[index - 1] + "/end", 0.2),
      ...(index + 1 === kinds.length ? {} : { until: mark(kind + "/end", 0.2) }),
    }),
  );
}
