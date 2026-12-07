import { AutoMovieEngineMotionFrame } from "@automovie/engine";
import type {
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionHumanBase,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { mean } from "./mean";

/**
 * Prepare the world frame of the ridden site, or the midpoint frame of two foot
 * sites, at a film second.
 */
export function prepareRideSite(
  scope: IAutoMovieMotionEntityReader.IScope,
  props: IAutoMovieMotionHumanBase.IRide<string>,
): (t: number) => IAutoMovieRigidTransform {
  if (props.feet === undefined)
    return AutoMovieEngineMotionFrame.prepareTransform(
      scope,
      props.site,
    )(props.site);
  const left: (t: number) => IAutoMovieRigidTransform =
    AutoMovieEngineMotionFrame.prepareTransform(
      scope,
      props.feet.left,
    )(props.feet.left);
  const right: (t: number) => IAutoMovieRigidTransform =
    AutoMovieEngineMotionFrame.prepareTransform(
      scope,
      props.feet.right,
    )(props.feet.right);
  return (t: number): IAutoMovieRigidTransform => mean([left(t), right(t)]);
}
