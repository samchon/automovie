import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import {
  type IHumanPerformanceIndex,
  getHumanPerformanceIndex,
} from "../../internal/action-placement/humanPerformanceIndex";

/*
 * A person in the list of the people the performance declares; none for a
 * subject it declares none under.
 */
export function findHumanPerson(
  self: Pick<IAutoMovieMotionHumanPerformanceState, "people">,
  subject: string,
): IAutoMovieMotionHumanSegment.IPerson | undefined {
  return self.people[findHumanPersonSlot(self, subject)];
}

/** The declaration-order slot of a performer, or -1 when absent. */
export function findHumanPersonSlot(
  self: Pick<IAutoMovieMotionHumanPerformanceState, "people">,
  subject: string,
): number {
  const indexed: IHumanPerformanceIndex | undefined =
    getHumanPerformanceIndex(self);
  return indexed === undefined
    ? self.people.findIndex(
        ({ performer }: IAutoMovieMotionHumanSegment.IPerson): boolean =>
          performer.subject === subject,
      )
    : (indexed.people.get(subject) ?? -1);
}
