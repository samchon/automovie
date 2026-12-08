import type { AutoMovieRenderInspectionGeometry } from "../../scene/AutoMovieRenderInspectionGeometry";
import type { CollisionSolidResult } from "./CollisionSolidResult";
import type { CollisionSurfaceRead } from "./CollisionSurfaceRead";
import type { CollisionWitnessOutcome } from "./CollisionWitnessOutcome";
import type { IFindCollisionWitnessProps } from "./IFindCollisionWitnessProps";
import { searchDirection } from "./searchDirection";

/**
 * Search the drawn surface of each part of a candidate pair for a point inside
 * the other part's solid deeper than the allowance at that point.
 *
 * Vertices are tested first, then drawn edges: two penetrating closed surfaces
 * meet along curves that end where an edge of one crosses the other, so when
 * both directions are searched completely without a witness the drawn surfaces
 * do not penetrate beyond the tolerance, and the pair is clear.
 *
 * @param props The pair, the part solids and surfaces, the allowance law and
 *   the shared work budget.
 * @returns A witness, a proof of clearance, an exhausted budget, or an
 *   incomplete search.
 */
export function findCollisionWitness(
  props: IFindCollisionWitnessProps,
): CollisionWitnessOutcome {
  const { pair, surfaces, solidOf, allowance, budget } = props;
  let limited: boolean = false;
  let complete: boolean = true;
  for (const [mover, holder] of [
    [pair.first, pair.second],
    [pair.second, pair.first],
  ] as const) {
    const source: AutoMovieRenderInspectionGeometry.IPartSurface | undefined =
      surfaces.get(mover);
    const holderSolid: CollisionSolidResult = solidOf(holder);
    if (
      source === undefined ||
      (!holderSolid.success && holderSolid.type === "incomplete")
    ) {
      complete = false;
      continue;
    }
    if (!holderSolid.success && holderSolid.type === "budget") {
      limited = true;
      continue;
    }
    const posed: CollisionSurfaceRead = source.read();
    if (!posed.success && posed.type === "budget") {
      limited = true;
      continue;
    }
    if (!posed.success && posed.type === "incomplete") {
      complete = false;
      continue;
    }
    const found: CollisionWitnessOutcome = searchDirection({
      mover,
      holder,
      source,
      posed: posed.surface,
      solid: holderSolid.solid,
      allowance,
      budget,
    });
    if (found.success && found.type === "witness") return found;
    if (!found.success && found.type === "budget") limited = true;
  }
  return limited
    ? { success: false, type: "budget" }
    : complete
      ? { success: true, type: "clear" }
      : { success: false, type: "incomplete" };
}
