import type { IAutoMovieMotionHumanUnseat } from "@automovie/interface";
import type { IHumanUnseatDataPush } from "./IHumanUnseatDataPush";

/**
 * Each fall's push, in the carrier's frame with `+X` toward the falling side
 * (provisional stage readings).
 */
export const HUMAN_UNSEAT_DATA_PUSHES: Readonly<Record<IAutoMovieMotionHumanUnseat.Fall, IHumanUnseatDataPush>> = {
  back: { direction: { x: 0, y: 0.3, z: -1 }, speed: 1.5 },
  side: { direction: { x: 1, y: 0.4, z: 0 }, speed: 1.5 },
  forward: { direction: { x: 0, y: 0.6, z: 1 }, speed: 2 },
  pullDown: { direction: { x: 1, y: -0.3, z: 0 }, speed: 2 },
  drag: { direction: { x: 1, y: 0.2, z: -0.3 }, speed: 1 },
  clear: { direction: { x: 1, y: 0.5, z: 0 }, speed: 1.5 },
  slump: { direction: { x: 1, y: 0, z: 0 }, speed: 0.5 },
};
