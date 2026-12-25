import type { IWindFinding } from "./IWindFinding";

/**
 * Tell a stated number that lies outside its range, and what is taken in its place.
 *
 * @param taken What the answer does without the number, as a sentence.
 */
export function tellWind(
  errors: IWindFinding[],
  cause: "gusts" | "branch",
  axis: string,
  value: number,
  unit: string,
  expected: string,
  taken: string,
): void {
  errors.push({
    domain: "constraint",
    kind: "range",
    severity: "error",
    cause,
    axis,
    path: `$input.${axis}`,
    value,
    feasible: { kind: "range", minimum: 0, maximum: null, unit },
    expected,
    reason: `${axis} is ${value} ${unit}. ${taken}`,
    fix: `State ${expected}.`,
  });
}
