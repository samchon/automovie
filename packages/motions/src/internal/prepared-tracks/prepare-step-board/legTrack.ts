import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareHumanLegTrack } from "../prepareHumanLegTrack";
import type { IBoardFrame } from "./IBoardFrame";

/** Retain the entry knee plane while anchoring or swinging the ankle. */
export function legTrack(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  frame: IBoardFrame,
  start: number,
  end: number,
  from: IAutoMovieRigidTransform,
  to?: IAutoMovieRigidTransform,
  land: number = end,
): IAutoMovieMotionHumanPreparedLimb {
  return prepareHumanLegTrack(context, {
    side,
    start,
    end,
    ...(frame.input === undefined ? {} : { input: frame.input }),
    keys: [
      {
        type: "stop",
        time: start,
        ankle: from.position,
        rotation: from.rotation,
      },
      ...(to === undefined ? [] : [{ type: "stop" as const, time: land, ankle: to.position, rotation: to.rotation }]),
    ],
  });
}
