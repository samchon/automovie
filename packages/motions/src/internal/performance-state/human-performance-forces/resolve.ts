import type { IAutoMovieMotionHumanPerformance, IAutoMovieMotionHumanForce, IAutoMovieMotionHumanPerformanceState, IAutoMovieMotionHumanSustainedForce } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

import { exerted as exerted2 } from "./exerted";
import { signature } from "./signature";

/*
 * Delivers the forces the people's actions put on one another (a grip's pull,
 * `IAutoMovieMotionHumanActionPlan.forces`) to the performers they act on.
 *
 * The people are placed on the scene's forces alone; every placed action's
 * forces are then moved to film seconds, clipped to the seconds the action
 * plays, and the people are placed again with them beside the scene's, so a
 * pulled partner's laws read the pull through their context whatever order the
 * people are placed in. A pull must not depend on its own effect, so the
 * second placement's forces must equal the first's, or the performance is
 * refused, the rule the cues to an entity follow (`HumanPerformanceEntities`).
 * A performance whose actions exert no force is placed once.
 */

/**
 * The resolved performance, every exerted force delivered.
 * Parameter input: The performance's input.
 * Parameter place: Places the people with the exerted forces, in film
 * seconds, beside the scene's.
 * Returns: The resolved state.
 * On a force on a subject the performance does not perform, or forces that
 * change once their subjects answer them.
 */
export function resolve(
  input: IAutoMovieMotionHumanPerformance.IInput,
  place: (
    exerted: readonly IAutoMovieMotionHumanForce[],
  ) => IAutoMovieMotionHumanPerformanceState,
): IAutoMovieMotionHumanPerformanceState {
  const first: IAutoMovieMotionHumanPerformanceState = place([]);
  const given: IAutoMovieMotionHumanSustainedForce[] = exerted2(input, first);
  if (given.length === 0) return first;
  const second: IAutoMovieMotionHumanPerformanceState = place(given);
  if (signature(exerted2(input, second)) !== signature(given))
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "forces",
      value: given
        .map((f: IAutoMovieMotionHumanSustainedForce): string => f.subject)
        .filter(
          (subject: string, i: number, all: readonly string[]): boolean =>
            all.indexOf(subject) === i,
        ),
      reason:
        "the forces the people exert change once their subjects answer them, so a pull depends on its own effect",
      fix: "exert the force over a window and at a value that do not depend on the subject's answer",
    });
  return second;
}
