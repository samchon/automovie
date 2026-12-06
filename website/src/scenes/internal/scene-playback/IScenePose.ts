import type { SceneTrack } from "../../SceneTrack";

/** A figure's pose input: one placement tuple per bone, in its group's order. */
export interface IScenePose {
  /** The placements, rewritten in place at each seek. */
  posed: SceneTrack.IPlacement[];
}
