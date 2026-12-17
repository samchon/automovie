import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";

/**
 * A world key held in a live input's frame read at its second: its point and
 * bend placed in the frame, its turn composed after the frame's inverse.
 */
export function prepareRidden(
  context: IAutoMovieMotionHumanActionContext,
  input: IAutoMovieMotionHumanPreparedInput,
): {
  frame: (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null>;
  local: (
    goal: IHumanLimbKey["goal"],
    frame: IAutoMovieRigidTransform,
  ) => IHumanLimbKey["goal"];
} {
  function local(
    goal: IHumanLimbKey["goal"],
    frame: IAutoMovieRigidTransform,
  ): IHumanLimbKey["goal"] {
    const local: (world: IAutoMovieVector3) => IAutoMovieVector3 =
      AutoMovieCoreRigidTransform.prepareLocalPoint(frame);
    return {
      ...goal,
      point: local(goal.point),
      bend: local(goal.bend),
      rotation: AutoMovieCoreQuaternion.multiply(
        AutoMovieCoreQuaternion.inverse(frame.rotation),
        goal.rotation,
      ),
    };
  }
  if (input.target.type === "site") {
    const at: ReturnType<ReturnType<typeof prepareHumanFrame>>["at"] =
      prepareHumanFrame(context, input.target)().at;
    return {
      frame: (
        _posture: IAutoMovieMotionHumanPosture,
        time: number,
      ): ReturnType<typeof at> =>
        at(time),
      local,
    };
  }
  const prepared: ReturnType<typeof prepareHumanFrame> =
    prepareHumanFrame(context, input.target);
  return {
    frame: (
      posture: IAutoMovieMotionHumanPosture,
      time: number,
    ): IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null> =>
      prepared((): IAutoMovieMotionHumanPosture => posture).at(time),
    local,
  };
}
