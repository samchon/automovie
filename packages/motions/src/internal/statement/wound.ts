import type { IAutoMovieInstantReference } from "@automovie/interface";

import type { IAutoMovieMotionJointWay } from "../../primitives/act/IAutoMovieMotionJointWay";
import type { IOwnNames } from "./IOwnNames";
import type { StatementDraft } from "./StatementDraft";
import { during } from "./during";
import { stated } from "./stated";
import { sum } from "./sum";

/**
 * The movement of each joint through a moment that it meets with speed, as a base.
 *
 * Each one comes from the pose before to its turn, starts there at its own time and runs
 * on behind the moment as far as its share says. Without the first part the body would
 * have to stand at the turn already.
 *
 * @param through Name of the moment.
 */
export function wound(
  joints: readonly IAutoMovieMotionJointWay[],
  through: string,
  own: IOwnNames,
): readonly StatementDraft[] {
  return joints.map(
    (
      { coordinate: { body, of, axis }, begins, turn, at: value, share, peak }: IAutoMovieMotionJointWay,
      index: number,
    ): StatementDraft => {
      const key = (
        when: IAutoMovieInstantReference,
        wanted: IAutoMovieMotionJointWay["turn"],
      ) => ({
        at: when,
        values: [{ of, ...(axis === undefined ? {} : { axis }), value: wanted }],
      });
      const start: IAutoMovieInstantReference = own.at(through, sum({ value: begins, factor: -1 }));
      return {
        type: "base",
        id: `joint${index}`,
        body,
        during: during(own.at("begin"), own.at("end")),
        keys: [key(start, turn), key(own.at(through), value)],
        pace: stated({ type: "eased" as const, passes: share, peak }),
        ramp: start,
      };
    },
  );
}
