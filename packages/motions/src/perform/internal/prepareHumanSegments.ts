import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import { carryHumanHolds } from "./carryHumanHolds";
import { composeHumanPerson } from "./composeHumanPerson";
import { composeHumanSegment } from "./composeHumanSegment";
import { fitHumanSegment } from "./fitHumanSegment";
import { prepareHumanTransition } from "./prepareHumanTransition";

/*
 * Solve every placed action's limb fits once, on the action as it is placed and
 * composed. An action that reads another person is solved after the action it
 * reads, found by the reads themselves (`IPerson.ready`); two that read each
 * other read the first one's goals without their fits.
 */
export function prepareHumanSegments(
  people: readonly IAutoMovieMotionHumanSegment.IPerson[],
): void {
  const begun: boolean[][] = people.map((): boolean[] => []);
  people.forEach(
    (person: IAutoMovieMotionHumanSegment.IPerson, p: number): void => {
      person.ready = (seconds: number): void => {
        const shown: number = person.segments.findLastIndex(
          (segment: IAutoMovieMotionHumanSegment): boolean =>
            segment.entryTime <= seconds + 1e-12,
        );
        if (shown !== -1) solve(person, begun[p]!, shown);
      };
    },
  );
  people.forEach(
    (person: IAutoMovieMotionHumanSegment.IPerson, p: number): void =>
      person.segments.forEach(
        (_segment: IAutoMovieMotionHumanSegment, i: number): void =>
          solve(person, begun[p]!, i),
      ),
  );
  for (const person of people) {
    person.ready = undefined;
    composeHumanPerson(person);
  }
}

/*
 * Solve an action after those before it, unless it is solved or being solved:
 * its fits, the fits of the actions laid over its span, the transition into it
 * from what its source now shows, and the holds it leaves.
 */
function solve(
  person: IAutoMovieMotionHumanSegment.IPerson,
  begun: boolean[],
  index: number,
): void {
  if (begun[index] === true) return;
  begun[index] = true;
  if (index > 0) solve(person, begun, index - 1);
  const segment: IAutoMovieMotionHumanSegment = person.segments[index]!;
  const until: number = person.segments[index + 1]?.entryTime ?? Infinity;
  segment.motion = fitHumanSegment(person, segment);
  for (const overlay of person.overlays)
    if (overlay.entryTime >= segment.entryTime && overlay.entryTime < until)
      overlay.motion = fitHumanSegment(person, overlay);
  if (segment.transition !== undefined)
    segment.transition = prepareHumanTransition(
      person,
      segment.transition.source,
      segment,
      segment.transition,
    );
  segment.composed = composeHumanSegment(person, segment);
  carryHumanHolds(person, segment, index);
}
