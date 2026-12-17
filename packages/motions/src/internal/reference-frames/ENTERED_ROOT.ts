import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetWorld,
} from "@automovie/interface";

import { IDENTITY } from "./IDENTITY";

const WORLD: IAutoMovieMotionFrameTargetWorld = {
  type: "world",
  transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
};

/** The performer's root frame as the action is entered, fixed in the world. */
export const ENTERED_ROOT: IAutoMovieMotionFrameTarget = {
  type: "kept",
  of: { type: "root" },
  from: WORLD,
  to: WORLD,
};
