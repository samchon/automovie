import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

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
  const [first, second]: readonly Vector[] = [touch.a, touch.b].map(
    ({ body, link }) => bodies[body]?.links[link]?.centre ?? touch.point,
  );
  const way: Vector = V.subtract(second, first);
  const length: number = V.length(way);
  return length > 0
    ? { ...touch, normal: V.scale(way, 1 / length) }
    : { ...touch, normal: V.create(0, 1), response: null };
}
