import type { IAutoMovieRigSolid } from "@automovie/interface";

import { upperSum } from "./upperSum";

/**
 * Say why a proof cannot tell whether a pair passed through each other, as a sentence,
 * or `null` when it can.
 *
 * An open surface has no inside. A solid that goes through it is noticed only by the
 * radius of the solid, which has to be more than what the proof lets go. The body below the
 * face of a ground of depth 0 is a solid of its own, which tells what goes through.
 */
export function proofFault(
  gap: number,
  a: readonly IAutoMovieRigSolid[],
  b: readonly IAutoMovieRigSolid[],
  slack: number,
): string | null {
  for (const [one, other] of [
    [a, b],
    [b, a],
  ] as const) {
    // The test on the other side is independent of which open surface it crosses.
    const surface = one.find((part) => part.kind === "mesh" && !part.closed);
    if (!surface) continue;
    for (const solid of other)
      if (upperSum(gap, radiusOf(solid)) <= slack)
        return `Solid ${surface.id} is an open surface, and ${solid.id} could pass through it and come no nearer than a touch.`;
  }
  return null;
}

/** Metres by which a solid stands out of the hull of its corners. */
function radiusOf(solid: IAutoMovieRigSolid): number {
  // A cylinder's flat-ended prism has no growth, at any resolution.
  return solid.kind === "sphere" || solid.kind === "capsule" ? solid.radius : 0;
}
