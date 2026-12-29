import type { IFinding } from "./IFinding";

/**
 * Say what an answer does not hold: which input, what was asked of it and what helps.
 *
 * A value that nobody stated is assumed, and the answer still does what was declared. So
 * `missing` warns. Every other kind says that what is played differs from the declaration.
 *
 * @param producer The operation that is asked.
 * @param value What was measured, or numbers of what it is about.
 * @param reason What is wrong and what is played in its place.
 */
export function createFinding(
  producer: string,
  kind: IFinding["kind"],
  value: number | readonly number[] | null,
  expected: string,
  reason: string,
  fix: string,
  severity: IFinding["severity"] = kind === "missing" ? "warning" : "error",
): IFinding {
  return {
    domain: "compiler",
    producer,
    kind,
    severity,
    segments: [],
    path: "",
    sources: [],
    iterations: [],
    value,
    expected,
    reason,
    fix,
  };
}
