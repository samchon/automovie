import type {
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareHumanRootTrack } from "../prepareHumanRootTrack";
import type { IBoardFrame } from "./IBoardFrame";

/** Keep root attitude relative to the frame that carries it. */
export function rootTrack(
  frame: IBoardFrame,
  start: number,
  end: number,
  pose: IAutoMovieRigidTransform,
): IAutoMovieMotionHumanPreparedRoot {
  return prepareHumanRootTrack({
    start,
    end,
    ...(frame.input === undefined ? {} : { input: frame.input }),
    position: [{ type: "stop", time: start, value: pose.position }],
    rotation: [{ type: "stop", time: start, value: pose.rotation }],
  });
}
