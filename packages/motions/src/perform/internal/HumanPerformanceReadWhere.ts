import type {
  IAutoMovieIntent,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { countPlacedHumanActionOccurrences } from "../../internal/action-placement/humanPerformanceIndex";
import { findHumanPerson } from "./findHumanPerson";

/*
 * Locate an intent by performer, action and next occurrence of its id: the
 * instance counts the person's placed actions and overlays of that id, plus
 * one.
 * Parameter self: The performance's state.
 * Parameter intent: The intent.
 * Returns: Its performer, action and instance.
 */
export function HumanPerformanceReadWhere(
  self: IAutoMovieMotionHumanPerformanceState,
  intent: IAutoMovieIntent,
): IAutoMovieMotionHumanRefusal.IWhere {
  const id: string = intent.anchor ?? intent.capability;
  const person: IAutoMovieMotionHumanSegment.IPerson | undefined =
    findHumanPerson(self, intent.subject);
  const instance: number =
    1 +
    (person === undefined
      ? 0
      : countPlacedHumanActionOccurrences(self, person, id));
  return {
    performer: intent.subject,
    act: intent.capability,
    instance,
  };
}
