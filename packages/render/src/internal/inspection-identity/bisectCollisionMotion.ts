import type { IAutoMovieCompilerInspection } from "@automovie/interface";
import type { IAtOutcome } from "./IAtOutcome";
import type { IBisectPair } from "./IBisectPair";
import type { IBisectSpan } from "./IBisectSpan";
import type { ICollisionMotionInstant } from "./ICollisionMotionInstant";
import type { ILayerState } from "./ILayerState";
import type { IOutcome } from "./IOutcome";
import { needsSplit } from "./needsSplit";
import { witnessAt } from "./witnessAt";

/**
 * Bisect a pair's span at placed instants until a witness, clearance or a
 * limit.
 */
export function bisectCollisionMotion(
  pair: IBisectPair,
  from: number,
  to: number,
  inspection: IAutoMovieCompilerInspection,
): IOutcome {
  const spans: IBisectSpan[] = [{ from, to, depth: 0 }];
  while (spans.length !== 0) {
    const span = spans.shift()!;
    const begin: ICollisionMotionInstant | "budget" = pair.at(span.from);
    const end: ICollisionMotionInstant | "budget" = pair.at(span.to);
    if (begin === "budget" || end === "budget")
      return { kind: "limit", reason: "motion-placement-limit" };
    const useSurfaceCheck: boolean =
      pair.budget.posedVertices > 1e12 && pair.budget.surfaceTriangles > 1e12;
    if (!needsSplit(pair, begin, end, useSurfaceCheck)) continue;
    // A span still moving at the depth limit is unproven: it is reported as
    // deferred coverage, never as clear, so the resolution and every interval
    // it leaves open are stated.
    if (span.depth >= pair.depth)
      return { kind: "limit", reason: "motion-subdivision-limit" };
    const middle: number = (span.from + span.to) / 2;
    if (middle <= span.from || middle >= span.to) continue;
    const placed: ICollisionMotionInstant | "budget" = pair.at(middle);
    if (placed === "budget")
      return { kind: "limit", reason: "motion-placement-limit" };
    const state: ILayerState | undefined = placed.layers.get(pair.id);
    if (state !== undefined) {
      const found: IAtOutcome = witnessAt(
        state,
        pair.a,
        pair.b,
        pair.budget,
        pair.exact,
        inspection,
      );
      if (found.kind === "limit") return found;
      if (found.kind === "witness")
        return { ...found, seconds: middle, from: span.from, to: span.to };
    }
    spans.push(
      { from: span.from, to: middle, depth: span.depth + 1 },
      { from: middle, to: span.to, depth: span.depth + 1 },
    );
  }
  return { kind: "clear" };
}
