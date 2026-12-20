import type { IAutoMovieConstraintError } from "@automovie/interface";

export function placementError(
  path: string,
  value: unknown,
  expected: string,
  overshoot?: number,
): IAutoMovieConstraintError {
  return { domain: "constraint", kind: overshoot === undefined ? "type" : "physics",
    severity: "error", path, value, expected, overshoot,
    reason: "The placed observation does not satisfy its declared constraint.",
    fix: "Check the source transform, assignment and authored limits." };
}
