import type { IAutoMovieNumberDrawn } from "@automovie/interface";

/** A quantity that is drawn close to a mean, which also tells it from the other draws of a declaration. */
export function drawnAbout(mean: number): IAutoMovieNumberDrawn {
  return { type: "drawn", law: "even", mean, deviation: 0.001, per: "occurrence" };
}
