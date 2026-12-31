import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";

/**
 * Find the direction of a touch whose normal has no length.
 *
 * It points from the centre of the link `a` to that of `b`, or from the only one that is known
 * through the point of the touch. Without any such line the pair passes.
 */
export function directTouch(
  touch: AutoMoviePhysicsImpact.ITouch,
  bodies: readonly AutoMoviePhysicsImpact.IBody[],
): AutoMoviePhysicsImpact.ITouch {
  const [first, second]: readonly IAutoMovieVector3[] = [touch.a, touch.b].map(
    ({ body, link }) => bodies[body]?.links[link]?.centre ?? touch.point,
  );
  const way: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(second, first);
  const length: number = AutoMovieGeometryVector3.length(way);
  return length > 0
    ? { ...touch, normal: AutoMovieGeometryVector3.scale(way, 1 / length) }
    : { ...touch, normal: AutoMovieGeometryVector3.create(0, 1), response: null };
}
