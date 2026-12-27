import type { IFinding } from "../findings/IFinding";
import { createFinding } from "../findings/createFinding";

/** One finding about an impact: which input, what was asked of it, what is played and what helps. */
export function tellImpact(
  segments: IFinding["segments"],
  kind: IFinding["kind"],
  value: number | readonly number[] | null,
  expected: string,
  reason: string,
  fix: string,
): IFinding {
  return {
    ...createFinding("AutoMoviePhysicsImpact.resolve", kind, value, expected, reason, fix),
    segments,
  };
}
