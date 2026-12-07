import type { IAutoMovieMotionHumanComposed } from "@automovie/interface";

import type { IPerson } from "./compose-human-segment/IPerson";
import type { ISegment } from "./compose-human-segment/ISegment";
import { prepareComposeHumanSegment } from "./prepareComposeHumanSegment";

/**
 * A placed action as its film span shows it, every input of it known at once:
 * its tracks, its transition and its anchors as the action holds them now.
 */
export function composeHumanSegment(
  person: IPerson,
  segment: ISegment,
): IAutoMovieMotionHumanComposed {
  return prepareComposeHumanSegment(person, segment)(segment.motion.tracks)(
    segment.transition,
    segment.anchors,
  );
}
