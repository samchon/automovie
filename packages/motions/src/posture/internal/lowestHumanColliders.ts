import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import { prepareHumanColliderPlacementMinima } from "./humanColliderPlacementMinima";

/*
 * Exact floor minimum from every current placed shape, world metres.
 */
export function prepareLowestHumanColliders(
  body: IAutoMovieMotionHumanBody,
): (bones: IAutoMovieResolvedBones) => number {
  const minima = prepareHumanColliderPlacementMinima(body.colliders.segments);
  return (bones: IAutoMovieResolvedBones): number => minima(bones)[0]!;
}
