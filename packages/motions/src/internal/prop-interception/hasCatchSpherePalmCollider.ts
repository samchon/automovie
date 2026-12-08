import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { readCatchSpherePalm } from "./readCatchSpherePalm";

/**
 * Whether the palm's bone carries a collider.
 */
export function hasCatchSpherePalmCollider(
  body: IAutoMovieMotionHumanBody,
  socket: ReturnType<typeof readCatchSpherePalm>,
): boolean {
  return body.colliders.bones.some(
    (bone: AutoMovieHumanoidBone): boolean => bone === socket.bone,
  );
}
