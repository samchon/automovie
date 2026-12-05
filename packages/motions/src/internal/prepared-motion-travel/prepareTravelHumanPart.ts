import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import type { IHumanInputSpeed } from "../action-preparation/IHumanInputSpeed";
import type { IHumanTravel } from "./IHumanTravel";
import type { IHumanTravelSpan } from "./IHumanTravelSpan";
import { prepareTravelHumanBone } from "./prepareTravelHumanBone";

/**
 * How far any point of one of the body's audited parts can move over a span,
 * metres: its bone's travel and the turn of the farthest point it carries.
 */
export function prepareTravelHumanPart(
  body: IAutoMovieMotionHumanBody,
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
  speeds: readonly IHumanInputSpeed[],
  part: number,
): (span: IHumanTravelSpan) => number {
  const bone: (span: IHumanTravelSpan) => IHumanTravel = prepareTravelHumanBone(
    body,
    tracks,
    speeds,
    body.tangle.parts[part]!.bone,
  );
  const reach: number =
    body.tangle.parts[part]!.extent +
    AutoMovieEngineVector3.length(body.colliders.segments[part]!.offset);
  return (span: IHumanTravelSpan): number => {
    const travel: IHumanTravel = bone(span);
    return travel.place + travel.turn * reach;
  };
}
