import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanColliders,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanCollidersCast } from "../collider-distance/prepareHumanCollidersCast";
import { POINT_LINK_OUTSIDE } from "./POINT_LINK_OUTSIDE";

/**
 * A terminal link's tip in its own frame: where a ray along the link's own
 * direction from its parent (its rest offset) meets the far end of its
 * colliders.
 */
export function pointLinkTip(
  cast: ReturnType<ReturnType<typeof prepareHumanCollidersCast>>,
  link: AutoMovieHumanoidBone,
  rest: IAutoMovieVector3,
): IAutoMovieVector3 {
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(rest);
  const hit: IAutoMovieMotionHumanColliders.IHit | undefined = cast(
    AutoMovieEngineVector3.scale(along, POINT_LINK_OUTSIDE),
    AutoMovieEngineVector3.scale(along, -1),
    POINT_LINK_OUTSIDE,
  );
  if (hit === undefined)
    throw new Error(`The ${link} has no colliders to end at`);
  return hit.point;
}
