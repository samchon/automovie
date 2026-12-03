import type {
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanForceSustainedInput,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanSustainedForce,
  IAutoMovieMotionHumanSustainedForceValue,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanForce } from "./HumanForce";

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
export namespace HumanPerformanceForces {
  /*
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
    const given: IAutoMovieMotionHumanSustainedForce[] = exerted(input, first);
    if (given.length === 0) return first;
    const second: IAutoMovieMotionHumanPerformanceState = place(given);
    if (signature(exerted(input, second)) !== signature(given))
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
}

/*
 * Every placed action's forces in film seconds, in performer order and then
 * placement order, each clipped to the seconds its action plays; a force left
 * with no seconds is dropped.
 */
function exerted(
  input: IAutoMovieMotionHumanPerformance.IInput,
  state: IAutoMovieMotionHumanPerformanceState,
): IAutoMovieMotionHumanSustainedForce[] {
  const performers: string[] = input.performers.map(
    (p: IAutoMovieMotionHumanPerformer): string => p.subject,
  );
  const result: IAutoMovieMotionHumanSustainedForce[] = [];
  for (const person of state.people) {
    const subject: string = person.performer.subject;
    for (const segment of [...person.segments, ...person.overlays])
      segment.motion.forces.forEach(
        (force: IAutoMovieMotionHumanForceSustainedInput, k: number): void => {
          if (!performers.includes(force.subject))
            throw new AutoMovieMotionHumanRefusal({
              kind: "participant",
              axis: `forces[${k}].subject`,
              value: force.subject,
              feasible: { kind: "alternatives", values: performers },
              reason: `the action exerts a force on "${force.subject}", whom the performance does not perform`,
              fix: "exert the force on a performer of the performance",
              performer: subject,
              act: segment.name,
            });
          const moved: IAutoMovieMotionHumanSustainedForce | null = film(
            force,
            segment,
          );
          if (moved !== null) result.push(moved);
        },
      );
  }
  return result;
}

/*
 * A force in film seconds: its window moved by the action's start and clipped
 * to the seconds the action plays, its rule read at the action's own second;
 * null when nothing of the window is played.
 */
function film(
  force: IAutoMovieMotionHumanForceSustainedInput,
  segment: IAutoMovieMotionHumanSegment,
): IAutoMovieMotionHumanSustainedForce | null {
  const start: number = Math.max(
    segment.entryTime,
    segment.offset + force.start,
  );
  const end: number = Math.min(segment.end, segment.offset + force.end);
  if (end < start) return null;
  const prepared: IAutoMovieMotionHumanForce = HumanForce.prepare(force);
  if (prepared.kind !== "sustained") return null;
  const value: IAutoMovieMotionHumanSustainedForceValue = prepared.force;
  return {
    ...prepared,
    start: start,
    end: end,
    force:
      value.type === "constant"
        ? value
        : {
            type: "rule",
            read: (t: number): IAutoMovieVector3 =>
              value.read(t - segment.offset),
          },
  };
}

/*
 * What two deliveries are compared by: each force's subject, site and window,
 * and its value at the window's start, middle and end.
 */
function signature(
  forces: readonly IAutoMovieMotionHumanSustainedForce[],
): string {
  return JSON.stringify(
    forces.map((f: IAutoMovieMotionHumanSustainedForce) => {
      const { force } = f;
      return [
        f.subject,
        f.at,
        f.start,
        f.end,
        // The last second of the window is read at its own end.
        force.type === "rule"
          ? [f.start, (f.start + f.end) / 2, f.end].map(
              (t: number): IAutoMovieVector3 => force.read(t),
            )
          : [force.value, force.value, force.value],
      ];
    }),
  );
}
