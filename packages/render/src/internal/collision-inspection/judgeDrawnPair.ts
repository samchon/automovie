import { AutoMoviePhysicsSurfaceCrossing } from "@automovie/physics";

import { COLLISION_TOLERANCE } from "./COLLISION_TOLERANCE";
import type { CollisionHitResolution } from "./CollisionHitResolution";
import type { IContactScope } from "./IContactScope";
import type { ICrossingRead } from "./ICrossingRead";
import type { IJudgeDrawnPairProps } from "./IJudgeDrawnPairProps";
import { readCrossingSurface } from "./readCrossingSurface";
import { spendCollisionWork } from "./spendCollisionWork";

/**
 * Ask physics how deep the drawn surfaces of a pair lie in each other.
 *
 * A depth within the give of the pair is a rest in contact and is clear. One within a named
 * allowance beyond the give is permitted. Two parts that own pieces of one surface are not
 * decided.
 */
export function judgeDrawnPair({
  first,
  second,
  give,
  scopes,
  budget,
}: IJudgeDrawnPairProps): CollisionHitResolution {
  if (first === undefined || second === undefined) return { success: false, type: "incomplete" };
  const a: ICrossingRead = readCrossingSurface(first);
  if (!a.success) return a;
  const b: ICrossingRead = readCrossingSurface(second);
  if (!b.success) return b;
  // Every place of a surface lies on it, so a surface tells no depth in itself.
  if (a.surface === b.surface) return { success: false, type: "incomplete" };
  if (!spendCollisionWork(budget, "comparisons", 1)) return { success: false, type: "budget" };
  const verdict: AutoMoviePhysicsSurfaceCrossing.IVerdict = AutoMoviePhysicsSurfaceCrossing.judge({
    a: stateSide(a, scopes.some((scope: IContactScope): boolean => scope.first !== undefined)),
    b: stateSide(b, scopes.some((scope: IContactScope): boolean => scope.second !== undefined)),
    give,
    allowances: scopes.map((scope: IContactScope) => ({
      ...(scope.first === undefined ? {} : { a: numberRegion(a, scope.first) }),
      ...(scope.second === undefined ? {} : { b: numberRegion(b, scope.second) }),
      depth: scope.maxPenetration,
    })),
    tolerance: COLLISION_TOLERANCE,
    budget: budget.surfaceTriangles ?? Infinity,
  });
  spendCollisionWork(budget, "surfaceTriangles", verdict.tests);
  if (verdict.type !== "beyond" && verdict.type !== "admitted")
    return verdict.type === "clear"
      ? { success: true, type: "clear" }
      : { success: false, type: verdict.type === "budget" ? "budget" : "incomplete" };
  const [x, y, z] = verdict.point;
  if (verdict.type === "beyond")
    return {
      success: true,
      type: "witness",
      point: { x, y, z },
      separation: -verdict.depth,
      cut: verdict.cut!,
    };
  return verdict.allowed > give
    ? {
        success: true,
        type: "permitted",
        point: { x, y, z },
        separation: -verdict.depth,
        allowance: verdict.allowed,
      }
    : { success: true, type: "clear" };
}

/** A part that owns a piece of its surface asks for that piece alone. */
function stateSide(
  { surface, owned, joints }: ICrossingRead.IReady,
  scoped: boolean,
): AutoMoviePhysicsSurfaceCrossing.IJudgedSide {
  if (owned !== null) return { surface, labels: owned, only: [1] };
  const named: ICrossingRead.IJoints | null = scoped ? joints() : null;
  return named === null ? { surface } : { surface, labels: named.labels };
}

/** The numbers of the joints that an allowance names. A name that no vertex has names no place. */
function numberRegion(
  { owned, joints }: ICrossingRead.IReady,
  names: readonly string[],
): readonly number[] {
  const numbers: ReadonlyMap<string, number> | undefined =
    owned === null ? joints()?.numbers : undefined;
  return names.flatMap((name: string): readonly number[] => {
    const number: number | undefined = numbers?.get(name);
    return number === undefined ? [] : [number];
  });
}
