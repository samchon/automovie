import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFrame,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareReferenceFrameAt } from "./prepareReferenceFrameAt";

/** Check a prepared frame's up axis against the film's angular tolerance. */
export function prepareHumanReferenceLevel(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<IAutoMovieMotionHumanFrame.ILevelProps, "target">,
): (t: number) => boolean {
  const frame: (t: number) => IAutoMovieRigidTransform = prepareReferenceFrameAt(
    context,
    {
      target: props.target,
    },
  );
  const least: number = Math.cos(
    (AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180,
  );
  return (t: number): boolean =>
    AutoMovieEngineQuaternion.rotateVector(frame(t).rotation, {
      x: 0,
      y: 1,
      z: 0,
    }).y >= least;
}
