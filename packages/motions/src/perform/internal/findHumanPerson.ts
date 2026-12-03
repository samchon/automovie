import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

/*
 * A person in the list of the people the performance declares; none for a
 * subject it declares none under.
 */
export function findHumanPerson(
  self: Pick<IAutoMovieMotionHumanPerformanceState, "people">,
  subject: string,
): IAutoMovieMotionHumanSegment.IPerson | undefined {
  return self.people.find(
    ({ performer }: IAutoMovieMotionHumanSegment.IPerson): boolean =>
      performer.subject === subject,
  );
}
