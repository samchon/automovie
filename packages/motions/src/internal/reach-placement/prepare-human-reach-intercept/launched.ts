import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanIntercept,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionPropLaunch,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * The launch the solve reads: the throwing action's one launch of the prop.
 */
export function launched(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanIntercept.ISolve,
): IAutoMovieMotionPropLaunch {
  const source: IAutoMovieMotionHumanPlacedAction = context.action(
    props.anchor,
  );
  const launches: readonly IAutoMovieMotionPropLaunch[] =
    source.motion.launches.filter(
      (launch: IAutoMovieMotionPropLaunch): boolean =>
        launch.prop === props.prop,
    );
  if (launches.length !== 1)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "anchor",
      value: props.anchor,
      reason: `the throwing action publishes ${launches.length} launches of ${props.prop}, not one`,
      fix: "name, in anchor, the action that releases the prop",
    });
  return launches[0]!;
}
