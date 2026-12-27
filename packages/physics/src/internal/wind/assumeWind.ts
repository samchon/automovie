import type { IWindFinding } from "./IWindFinding";

/**
 * Tell what nobody stated about a wind or a beam, and what is assumed in its place.
 *
 * @param value The number that is assumed, or up to which the assumption holds.
 * @param assumed The assumption, as a sentence.
 */
export function assumeWind(
  told: IWindFinding[],
  cause: IWindFinding["cause"],
  axis: string,
  value: number,
  expected: string,
  assumed: string,
): void {
  told.push({
    domain: "constraint",
    kind: "missing",
    severity: "warning",
    cause,
    axis,
    path: `$input.${axis}`,
    value,
    feasible: null,
    expected,
    reason: assumed,
    fix: `State ${expected}.`,
  });
}
