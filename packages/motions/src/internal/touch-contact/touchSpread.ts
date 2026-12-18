import type {
  IAutoMovieMotionHumanTouchForm,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

/**
 * A measure of one kind of touch as a performer repeats it. A novice strays a
 * quarter and an elite a tenth, half of it habit (provisional).
 */
export function touchSpread(
  kind: IAutoMovieMotionHumanTouchForm.Kind,
  measure: "lift" | "travel" | "hold",
  value: number,
): IAutoMovieMotionHumanVariation.IRange {
  return {
    key: `touch.${kind}.${measure}`,
    novice: value,
    elite: value,
    unit: measure === "hold" ? "s" : "",
    axis: measure === "hold" ? "timing" : "path",
    scatter: [0.25, 0.1],
    source: {
      type: "provisional",
      missing:
        "the between- and within-person spread of a touch's stroke amplitude and dwell for each touch kind (Jung et al. 2017 report durations and pressures per gesture class, not their spread per person)",
    },
  };
}
