import type { CollisionHitResolution } from "./CollisionHitResolution";
import type { IResolveCollisionHitProps } from "./IResolveCollisionHitProps";
import { judgeDrawnPair } from "./judgeDrawnPair";
import { listContactScopes } from "./listContactScopes";

/**
 * Resolve one candidate pair of the Engine layer search into evidence.
 *
 * A permitted pair stays permitted. Exact shapes touching within the native
 * query's precision are clear. Two parts of one jointed body that meet within
 * its give rest in contact: a pair no deeper than the give is clear, by the gap
 * rounded down, so that a depth just beyond the give does not pass. A
 * confirmed exact pair otherwise keeps its measured witness. Any other pair is
 * judged by physics from the drawn surfaces of its parts.
 *
 * @param props The hit, the frame's surfaces, the named windows, the pair's give
 *   and the shared budget.
 * @returns The resolution of the pair.
 */
export function resolveCollisionHit(
  props: IResolveCollisionHitProps,
): CollisionHitResolution {
  const { hit } = props;
  if (hit.status === "permitted") return {
    success: true, type: "permitted", point: hit.point,
    separation: hit.separation!, allowance: hit.allowance!,
  };
  if (hit.status === "candidate" && hit.basis === "displayed")
    return { success: true, type: "clear" };
  if (hit.status === "confirmed")
    return hit.separationLower !== null && -hit.separationLower <= props.give
      ? { success: true, type: "clear" }
      : {
          success: true,
          type: "witness",
          point: hit.point!,
          separation: hit.separation!,
        };
  return judgeDrawnPair({
    first: props.surfaces.get(hit.first),
    second: props.surfaces.get(hit.second),
    give: props.give,
    scopes: listContactScopes(props.allowances, props.seconds, hit),
    budget: props.budget,
  });
}
