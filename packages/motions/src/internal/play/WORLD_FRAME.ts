import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

/** The frame of the world itself, for what is stated in no other one. */
export const WORLD_FRAME = {
  type: "world",
  transform: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
} as const satisfies IAutoMovieMotionFrameTarget;
