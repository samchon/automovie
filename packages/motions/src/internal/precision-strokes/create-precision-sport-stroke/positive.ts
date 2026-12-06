import {
  AutoMovieMotionHumanRefusal,
} from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * Positive authored timing and speed, with admission kept at the
 * stroke.
 */
export function positive(axis: string, value: number): number {
  if (value > 0) return value;
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value,
    reason: `${axis} must be positive`,
    fix: `give a positive ${axis}`,
  });
}
