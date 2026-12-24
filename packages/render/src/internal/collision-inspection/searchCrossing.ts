import type * as THREE from "three";

import type { CollisionWitnessOutcome } from "./CollisionWitnessOutcome";
import type { ICutSide } from "./ICutSide";
import type { ISearchCrossingProps } from "./ISearchCrossingProps";
import type { ISurfaceCut } from "./ISurfaceCut";
import type { ITriangleHierarchy } from "./ITriangleHierarchy";
import { POSED_TRIANGLES } from "./POSED_TRIANGLES";
import { areSurfacesSeparated } from "./areSurfacesSeparated";
import { buildTriangleHierarchy } from "./buildTriangleHierarchy";
import { cutSurfaces } from "./cutSurfaces";
import { measureCutSides } from "./measureCutSides";
import { spendCollisionWork } from "./spendCollisionWork";
import { tolerance } from "./tolerance";
import { witness } from "./witness";

/**
 * Search two surfaces for a place where one goes through the other, when one of
 * them is open and has no inside.
 *
 * Its depth is how far the smaller side of the cut reaches beyond the other
 * surface, taken on the surface where that is less: a ball that sinks a
 * centimetre through a sheet is a centimetre deep, however wide the sheet is.
 * Surfaces that only touch have a side of no depth and are clear.
 */
export function searchCrossing(
  props: ISearchCrossingProps,
): CollisionWitnessOutcome {
  const { first, second, allowance, budget, observeAllowed }: ISearchCrossingProps = props;
  const [firstTree, secondTree]: ITriangleHierarchy[] = [first, second].map(
    ({ surface }: ISearchCrossingProps.IPart): ITriangleHierarchy =>
      surface[POSED_TRIANGLES]?.() ?? buildTriangleHierarchy(surface),
  );
  if (
    first.surface.triangles.length === 0 ||
    second.surface.triangles.length === 0
  )
    return { success: true, type: "clear" };
  if (
    !spendCollisionWork(
      budget,
      "surfaceTriangles",
      (first.surface.triangles.length + second.surface.triangles.length) / 3,
    )
  )
    return { success: false, type: "budget" };
  // Only the search for parts that touch as built asks for a gap.
  const gap: number = -allowance(first.id, undefined, undefined);
  if (
    gap > 0 &&
    !areSurfacesSeparated(first.surface, firstTree!, second.surface, secondTree!, gap)
  )
    return witness(first.surface.values[first.surface.triangles[0]!]!, 0);

  const cut: ISurfaceCut = cutSurfaces(
    first.surface, firstTree!, second.surface, secondTree!,
    first.owns === undefined && second.owns === undefined
      ? undefined
      : (point: THREE.Vector3): boolean =>
          (first.owns?.(point) ?? true) && (second.owns?.(point) ?? true),
  );
  if (cut.point === null) return { success: true, type: "clear" };
  const spend = (): boolean => spendCollisionWork(budget, "comparisons", 1);
  const parts = [
    {
      mover: first,
      holder: second,
      measured: measureCutSides(
        first.surface,
        cut.edges[0],
        second.surface,
        secondTree!,
        spend,
      ),
    },
    {
      mover: second,
      holder: first,
      measured: measureCutSides(
        second.surface,
        cut.edges[1],
        first.surface,
        firstTree!,
        spend,
      ),
    },
  ];
  const known: { mover: ISearchCrossingProps.IPart; holder: ISearchCrossingProps.IPart; parted: boolean; sides: readonly ICutSide[] }[] = [];
  for (const { mover, holder, measured } of parts) {
    if (measured === null) return { success: false, type: "budget" };
    if (measured.sides.length !== 0) known.push({ mover, holder, ...measured });
  }
  // A surface that the cut parts tells more than one it only slits.
  known.sort((a, b): number =>
    Number(b.parted) - Number(a.parted) || a.sides[0]!.depth - b.sides[0]!.depth);
  const chosen: (typeof known)[number] | undefined = known[0];
  if (chosen === undefined) return { success: true, type: "clear" };
  const { mover, holder, sides }: typeof chosen = chosen;
  for (const { depth, vertex, nearest } of sides) {
    const point: THREE.Vector3 = mover.surface.values[vertex]!;
    const error: number = tolerance(
      mover.surface.error + holder.surface.error,
      point,
    );
    const joint: string | undefined = mover.surface.label?.(vertex);
    const other: string | undefined = holder.surface.label?.(nearest);
    const allowed: number = allowance(mover.id, joint, other);
    if (depth > allowed + error) {
      const outcome: CollisionWitnessOutcome = witness(point, -depth);
      return outcome.success && outcome.type === "witness"
        ? { ...outcome, cut: cut.length }
        : outcome;
    }
    if (allowed > 0 && depth > error)
      observeAllowed?.(point, -depth, mover.id, joint, other);
  }
  return { success: true, type: "clear" };
}
