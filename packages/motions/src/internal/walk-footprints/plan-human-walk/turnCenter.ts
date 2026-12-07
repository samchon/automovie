import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanStep,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWalkPath } from "../IWalkPath";
import { ankleMiddle } from "./ankleMiddle";

/**
 * A direct turn at the entered site keeps its feet centered where they stood.
 * The rig's root and the standing ankles can have different floor origins.
 * Either can identify the site, and the path still owns root place and timing.
 */
export function turnCenter(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanStep.IMeasureLocomote,
  path: IWalkPath,
): IAutoMovieVector3 | undefined {
  const { face, facing }: IAutoMovieMotionHumanStep.IMeasureLocomote = props;
  if (face === undefined || (facing !== undefined && facing !== "path"))
    return undefined;
  const { left, right }: IAutoMovieMotionHumanEntryState["feet"] =
    context.entry.feet;
  const center: IAutoMovieVector3 = ankleMiddle(left.ankle, right.ankle);
  if (path.length === 0) return center;
  if (props.path?.length !== 1) return undefined;
  const to: IAutoMovieVector3 = props.path[0]!;
  const site: number = AutoMovieEngineFilmTolerance.SITE;
  return path.length <= site ||
    Math.hypot(to.x - center.x, to.z - center.z) <= site
    ? center
    : undefined;
}
