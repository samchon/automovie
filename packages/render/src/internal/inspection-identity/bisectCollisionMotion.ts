import type { IAutoMovieCompilerInspection } from "@automovie/interface";

import type { IAtOutcome } from "./IAtOutcome";
import type { IBisectPair } from "./IBisectPair";
import type { IBisectSpan } from "./IBisectSpan";
import type { ICollisionMotionInstant } from "./ICollisionMotionInstant";
import type { ILayerState } from "./ILayerState";
import type { IOutcome } from "./IOutcome";
import { isPairApartAt } from "./isPairApartAt";
import { needsSplit } from "./needsSplit";
import { witnessAt } from "./witnessAt";

/**
 * Bisect a pair's span at placed instants until a witness, clearance or a
 * limit.
 *
 * Halving comes to an end by itself while the parts are apart at both ends of a
 * span: what they move in it gets shorter than the room between them. Parts
 * that touch at an end have no room, so the depth ends their halving.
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
    if (!needsSplit(pair, begin, end)) continue;
    // A span left open is reported as not checked, never as clear.
    const [first, last] = [begin, end].map((instant) =>
      instant.layers.get(pair.id),
    );
    if (
      span.depth >= pair.depth &&
      !(
        first !== undefined &&
        last !== undefined &&
        isPairApartAt(first, pair.a, pair.b) &&
        isPairApartAt(last, pair.a, pair.b)
      )
    )
      return { kind: "limit", reason: "motion-subdivision-limit" };
    const middle: number = (span.from + span.to) / 2;
    if (middle <= span.from || middle >= span.to) continue;
    const placed: ICollisionMotionInstant | "budget" = pair.at(middle);
    if (placed === "budget")
      return { kind: "limit", reason: "motion-placement-limit" };
    const state: ILayerState | undefined = placed.layers.get(pair.id);
    if (state !== undefined) {
      pair.pose(state);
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
