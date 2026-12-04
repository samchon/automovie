import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { HumanRideHands, IHumanRideHandsMaterialGrip } from "../../rider-placement/riding/HumanRideHands";
import type { IHumanLungeChangeTarget } from "./IHumanLungeChangeTarget";

/*
 * A hand's grip between the line and the whip's aim.
 * Parameter line: The line's grip for this hand.
 * Parameter aim: The whip's grip for this hand.
 * Parameter target: The hand's target.
 * Parameter out: The horizontal direction from the centre toward the horse.
 * Returns: The grip the hand closes on.
 */
export function humanLungeChangeGrip(
  line: IHumanRideHandsMaterialGrip,
  aim: IHumanRideHandsMaterialGrip,
  target: IHumanLungeChangeTarget,
  out: IAutoMovieVector3,
): IHumanRideHandsMaterialGrip {
  const axis: IAutoMovieVector3 = line.axis ?? out;
  const toward: IAutoMovieVector3 =
    AutoMovieEngineVector3.dot(axis, out) >= 0
      ? axis
      : AutoMovieEngineVector3.scale(axis, -1);
  const held: IHumanRideHandsMaterialGrip =
    target.along === 0
      ? line
      : {
          ...line,
          point: AutoMovieEngineVector3.addScaled(
            line.point,
            toward,
            target.along,
          ),
        };
  if (target.line >= 1) return held;
  if (target.line <= 0) return { ...aim, reinPalm: line.reinPalm };
  const w: number = target.line;
  const sense: IAutoMovieVector3 =
    aim.axis === undefined ||
    AutoMovieEngineVector3.dot(toward, aim.axis) >= 0
      ? toward
      : AutoMovieEngineVector3.scale(toward, -1);
  return {
    ...held,
    point: AutoMovieEngineVector3.prepareLerp(aim.point, held.point)(w),
    axis: AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.prepareLerp(aim.axis ?? sense, sense)(w),
    ),
    normal: AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.prepareLerp(aim.normal, held.normal)(w),
    ),
  };
}
