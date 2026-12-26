import { AutoMovieMotionWalk } from "@automovie/motions";

import { START } from "../../catalog/stage";

export function walk(body: string, motion: Pick<AutoMovieMotionWalk.IWalk, "steps" | "seconds" | "arms"> &
  Partial<AutoMovieMotionWalk.IWalk>) {
  return AutoMovieMotionWalk.walk({
    id: body + "Walk", body, from: START, by: "scene", on: AutoMovieMotionWalk.ROLLS,
    loads: 0.4, settles: 0.45, shared: 0.23, lifts: 0.06, trunk: AutoMovieMotionWalk.TRUNK,
    ...motion,
  });
}
