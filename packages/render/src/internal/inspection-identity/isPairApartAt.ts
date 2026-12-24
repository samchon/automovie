import type { ICollisionPartSurface } from "../collision-inspection/ICollisionPartSurface";
import type { IRigidSurfaceSnapshot } from "../collision-inspection/IRigidSurfaceSnapshot";
import { areLocalRigidSurfacesSeparated } from "../collision-inspection/areLocalRigidSurfacesSeparated";
import { areRigidBoxesSeparated } from "../collision-inspection/areRigidBoxesSeparated";
import { isDeformingPairSeparatedOverSpan } from "../collision-inspection/isDeformingPairSeparatedOverSpan";
import { readCollisionRoundingBound } from "../collision-inspection/readCollisionRoundingBound";
import type { ILayerState } from "./ILayerState";
import { isPosedAt } from "./isPosedAt";

/**
 * Whether the drawn surfaces of a pair are proven to have room between them at
 * one instant. False is also the answer when nothing proves it.
 */
export function isPairApartAt(state: ILayerState, a: string, b: string): boolean {
  if (!isPosedAt(state, a) || !isPosedAt(state, b)) return false;
  const first: ICollisionPartSurface = state.collected.surfaces.get(a)!;
  const second: ICollisionPartSurface = state.collected.surfaces.get(b)!;
  const left: IRigidSurfaceSnapshot | undefined = first.rigidSnapshot;
  const right: IRigidSurfaceSnapshot | undefined = second.rigidSnapshot;
  if (left === undefined || right === undefined)
    return isDeformingPairSeparatedOverSpan(first, first, second, second);
  if (!left.topology.closed || !right.topology.closed) return false;
  const rounding: number = readCollisionRoundingBound([
    [left.topology.bounds, left.world],
    [right.topology.bounds, right.world],
  ]);
  return (
    areRigidBoxesSeparated(
      left.topology.bounds, left.world, right.topology.bounds, right.world, rounding,
    ) !== null ||
    areLocalRigidSurfacesSeparated(
      left.topology, left.world, right.topology, right.world, rounding,
    ) !== null
  );
}
