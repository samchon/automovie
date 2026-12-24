import type { AutoMovieStagingFindingKind } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { FRAME } from "./FRAME";
import { readMoveFrame } from "./readMoveFrame";

/** Greatest slope between two surfaces that count as one plane, radians. */
const SLOPE: number = 1 / 1_048_576;

/**
 * Find two fluids that would fill one place around the same body.
 *
 * Two that fill all space always do. Two that end at a surface do unless one lies above
 * the other, with its surface turned over. That is read at the begin, the middle and the
 * end of their common time.
 *
 * @returns The two statements with what is wrong, or `null`.
 */
export function checkFluids(
  fluids: readonly AutoMoviePhysicsInfluencePreparing.ILaw.IFluid[],
): { readonly kind: AutoMovieStagingFindingKind; readonly statements: readonly [number, number]; readonly reason: string } | null {
  for (const [index, a] of fluids.entries())
    for (const b of fluids.slice(0, index)) {
      const start: number = Math.max(a.during.start, b.during.start);
      const end: number = Math.min(a.during.end, b.during.end);
      if (start >= end || a.bounded !== b.bounded) continue;
      const statements: [number, number] = [b.statement, a.statement];
      if (!a.bounded) return { kind: "conflict", statements, reason: "Two fluids that fill all space surround one body at once." };
      if (a.surface.type === "link" || b.surface.type === "link")
        return { kind: "unsupported", statements, reason: "Two fluids surround one body at once, and a link carries the surface of one, so it is not known whether they fill one place." };
      const [p, q]: [Float64Array, Float64Array] = [new Float64Array(FRAME), new Float64Array(FRAME)];
      for (const second of [start, (start + end) / 2, end]) {
        readMoveFrame(a.surface.move, second, p, 0);
        readMoveFrame(b.surface.move, second, q, 0);
        const [x, y, z]: [number, number, number] = [p[4] + q[4], p[7] + q[7], p[10] + q[10]];
        const over: number = (p[0] - q[0]) * p[4] + (p[1] - q[1]) * p[7] + (p[2] - q[2]) * p[10];
        const far: number = Math.max(1, Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]), Math.abs(p[2] - q[2]));
        if (Math.sqrt(x * x + y * y + z * z) > SLOPE || over > SLOPE * far)
          return { kind: "conflict", statements, reason: "Two fluids with a surface fill one place around a body at once." };
      }
    }
  return null;
}
