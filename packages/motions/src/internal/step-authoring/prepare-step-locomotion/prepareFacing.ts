import type { IAutoMovieMotionHumanStep } from "@automovie/interface";

import type { Facing as PrepareStepLocomotionFacing } from "./Facing";
import { unsupported as prepareStepLocomotionUnsupported } from "./unsupported";

/** Bind a fixed facing independently of the route. */
export function prepareFacing(
  props: IAutoMovieMotionHumanStep.IMeasureLocomote,
  yaw: number,
): PrepareStepLocomotionFacing {
  const facing: IAutoMovieMotionHumanStep.IMeasureLocomote["facing"] = props.facing;
  if (facing === undefined || facing === "path")
    return props.mode === "backpedal" ? { type: "yaw", yaw } : undefined;
  if (facing.type === "yaw") return facing;
  if (facing.type === "world")
    return { type: "toward", toward: facing.transform.position };
  throw prepareStepLocomotionUnsupported(
    "facing",
    facing.type,
    "use a fixed yaw or world point",
  );
}
