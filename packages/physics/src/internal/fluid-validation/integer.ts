import type { IAutoMovieViolationCollector } from "@automovie/interface";

/**
 * Require a safe integer inside inclusive bounds; one constant-work predicate
 * appends at most one finding without clamping.
 */
export function integer(
  out: IAutoMovieViolationCollector,
  path: string,
  label: string,
  value: number,
  min: number,
  max: number,
): void {
  if (
    value < min ||
    value > max ||
    Math.abs(value) > Number.MAX_SAFE_INTEGER ||
    Math.floor(value) !== value
  )
    out.push(
      "type",
      path,
      `${label} must be an integer within [${min}, ${max}]`,
      value,
    );
}
