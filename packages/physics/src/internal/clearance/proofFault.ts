import type { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";
import type { IClearancePart } from "./IClearancePart";
import type { IClearanceSolid } from "./IClearanceSolid";

/**
 * Say why a proof cannot tell whether a pair passed through each other, as a sentence,
 * or `null` when it can.
 *
 * An open surface has no inside. A solid that goes through it is noticed only by the
 * radius of the solid, which has to be more than what the proof lets go. The body below the
 * face of a ground of depth 0 is a solid of its own, which tells what goes through.
 */
export function proofFault(
  { gap }: AutoMoviePhysicsClearanceProof.IPair,
  a: IClearancePart,
  b: IClearancePart,
  slack: number,
): string | null {
  for (const [one, other] of [
    [a, b],
    [b, a],
  ] as const) {
    // The test on the other side is independent of which open surface it crosses.
    const surface = one.solids.find((part) =>
      part.type === "surface" && !part.closed && part.solid.kind !== "terrain",
    );
    if (!surface) continue;
    for (const solid of other.solids)
      if (gap + radiusOf(solid) <= slack)
        return `Solid ${surface.solid.id} is an open surface, and ${solid.solid.id} could pass through it and come no nearer than a touch.`;
  }
  return null;
}

/** Metres by which a solid stands out of the hull of its corners. */
function radiusOf(solid: IClearanceSolid): number {
  return solid.type === "ground" ? 0 : solid.corners.radius;
}
