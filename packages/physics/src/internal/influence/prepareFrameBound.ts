import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { FRAME_BOUNDS } from "./FRAME_BOUNDS";
import type { IFrameBounder } from "./IFrameBounder";
import { chainFrameBound } from "./chainFrameBound";

/** Prepare how far and how fast a stated frame can go, or give `null` where nothing tells it. */
export function prepareFrameBound(
  frame: AutoMoviePhysicsInfluencePreparing.IFrame,
  bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[],
): IFrameBounder | null {
  return chainFrameBound(frame, bodies, FRAME_BOUNDS);
}
