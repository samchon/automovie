import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import { carryHumanHolds } from "./carryHumanHolds";
import { composeHumanSegment } from "./composeHumanSegment";

/*
 * Compose a person's placed actions again after a placement, a layer or a stop
 * changed them, each in film order, so a hold is carried as the action that
 * took it leaves it.
 */
export function composeHumanPerson(
  person: IAutoMovieMotionHumanSegment.IPerson,
): void {
  person.segments.forEach(
    (segment: IAutoMovieMotionHumanSegment, index: number): void => {
      segment.composed = composeHumanSegment(person, segment);
      carryHumanHolds(person, segment, index);
    },
  );
}
