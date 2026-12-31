import { AutoMoviePhysicsSharedRoom } from "@automovie/physics";

import type { CollisionHitResolution } from "./CollisionHitResolution";
import type { ICollisionWitness } from "./ICollisionWitness";
import type { ICollisionWitnessBudget } from "./ICollisionWitnessBudget";
import { spendCollisionWork } from "./spendCollisionWork";

/**
 * Ask physics whether a pair, whose edges lie no deeper than they may, fills the same room deeper
 * than that. A surface that is not closed holds no room.
 *
 * @param pair The same sides, give, allowances and tolerance by which the edges were judged.
 * @param permitted Whether the edges already show a depth that an allowance admits. Then only a
 *   room that is too deep adds to it.
 * @returns `null` where no common room changes what the edges tell.
 */
export function judgeDrawnRoom(
  pair: Omit<AutoMoviePhysicsSharedRoom.IProps, "budget">,
  permitted: boolean,
  budget: ICollisionWitnessBudget,
): CollisionHitResolution | null {
  const verdict: AutoMoviePhysicsSharedRoom.IVerdict = AutoMoviePhysicsSharedRoom.judge({
    ...pair,
    budget: budget.surfaceTriangles ?? Infinity,
  });
  spendCollisionWork(budget, "surfaceTriangles", verdict.tests);
  if (verdict.type === "budget") return { success: false, type: "budget" };
  if (verdict.type === "open") return { success: false, type: "incomplete" };
  if (verdict.type !== "shared" || (verdict.permitted && permitted)) return null;
  const [x, y, z]: readonly [number, number, number] = verdict.point;
  const place: Pick<ICollisionWitness, "point" | "separation"> = {
    point: { x, y, z },
    separation: -verdict.depth,
  };
  return verdict.permitted
    ? { success: true, type: "permitted", ...place, allowance: verdict.allowed }
    : { success: true, type: "witness", ...place };
}
