import type { IAutoMovieBodyMeasure } from "@automovie/interface";

/** The `body` argument of `band`. */
export interface IBandBody {
  measure: Pick<IAutoMovieBodyMeasure, "thigh" | "shank">;
}
