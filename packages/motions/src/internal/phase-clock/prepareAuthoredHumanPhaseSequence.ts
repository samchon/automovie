import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionClockPhase,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IPhaseTimingAxis } from "./IPhaseTimingAxis";
import { MOTION_CLOCK_END } from "./MOTION_CLOCK_END";
import { MOTION_CLOCK_START } from "./MOTION_CLOCK_START";
import { fixedPhaseLengths } from "./fixedPhaseLengths";
import { motionClockSequence } from "./motionClockSequence";
import { motionManner } from "./motionManner";
import { motionMannerTime } from "./motionMannerTime";
import { prepareHumanPhaseAliases } from "./prepareHumanPhaseAliases";
import { preparePhaseTiming } from "./preparePhaseTiming";
import { readAuthoredHumanPhases } from "./readAuthoredHumanPhases";

/**
 * Lays out named phases in order on one clock, for an action whose shape is
 * not a single reach (a climb's rungs, a throw's wind-up, stride and
 * release).
 *
 * Use it for every action that is not a single reach. Each phase's name is
 * an instant at its opening second, `start` opens the first and `end` closes
 * the last, so the instants are the running sum of the lengths; mark a
 * first phase `event: false` so it does not repeat `start` as an event. The
 * manner scales the moving phases by its tempo and the `still` phases by its
 * hold factor, as {@link of} does; a `fixed` phase keeps its seconds. A
 * phase with `event: false` is an instant but no event, and each of `names`
 * is one more name for its instant.
 *
 * @param context The action's context, whose performer, manner draws and
 *   tempo time the moving phases.
 * @param props The phases in order.
 * @returns The phases, whose instants are the given names, `start`, `end`
 *   and the added names.
 * @throws {AutoMovieMotionHumanRefusal} `parameter`: on a repeated or
 *   reserved name (axis `phases[i].name`), a negative length (axis
 *   `phases[i].length`), a scaled `duration` below zero or `reference` at
 *   or below zero (axis `phases[i].length.<field>`), phases of no length
 *   at all (axis `phases`), a name that repeats an instant (axis
 *   `names.<instant>`), or a cycle span that does not close after it opens
 *   (axis `phases[i].length.end`);
 *   `participant` on a cycle span whose entity or cycle the context cannot
 *   read, or whose cycle stops first (axis `phases[i].length`); `parameter`
 *   on a phase pinned to end before it opens (axis `phases[i].length`).
 */
export function prepareAuthoredHumanPhaseSequence<
  Name extends string,
  Alias extends string = never,
>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanPhases.ISequence<Name, Alias>,
): IAutoMovieMotionHumanPhases<Name | "start" | "end" | Alias> {
  const names: Set<string> = new Set();
  const lengths: IPhaseTimingAxis[] = props.phases.map(
    (phase: IAutoMovieMotionHumanPhases.IPhase<Name>, i: number): IPhaseTimingAxis => {
      const name: string = phase.name;
      const reserved: boolean =
        name === MOTION_CLOCK_START || name === MOTION_CLOCK_END;
      if (reserved || names.has(name))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `phases[${i}].name`,
          value: name,
          reason: reserved
            ? `"${name}" is an instant every clock has`
            : `"${name}" names an earlier phase too`,
          fix: "give each phase its own name other than start and end",
        });
      names.add(name);
      return {
        opening: name,
        axis: `phases[${i}].length`,
        length: phase.length,
      };
    },
  );
  const holds: string[] = props.phases.flatMap(
    (phase: IAutoMovieMotionHumanPhases.IPhase<Name>): string[] =>
      phase.still === true ? [phase.name] : [],
  );
  const fixed: string[] = props.phases.flatMap(
    (phase: IAutoMovieMotionHumanPhases.IPhase<Name>): string[] =>
      phase.still !== true && phase.fixed === true ? [phase.name] : [],
  );
  const silent: string[] = props.phases.flatMap(
    (phase: IAutoMovieMotionHumanPhases.IPhase<Name>): string[] =>
      phase.event === false ? [phase.name] : [],
  );
  const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
    context,
    props.manner,
  );
  const spans = (): IAutoMovieMotionManner.ISpans => ({
    holds,
    fixed: [...fixed, ...fixedPhaseLengths(lengths)],
  });
  const { clock, uses } = preparePhaseTiming(
    context,
    lengths,
    (durations: readonly number[]): IAutoMovieMotionClock => {
      const phases: IAutoMovieMotionClockPhase[] = lengths.map(
        (axis: IPhaseTimingAxis, i: number): IAutoMovieMotionClockPhase => ({
          name: axis.opening,
          duration: durations[i]!,
        }),
      );
      if (
        phases.every(
          (p: IAutoMovieMotionClockPhase): boolean => p.duration === 0,
        )
      )
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "phases",
          value: props.phases.length,
          reason: "the phases have no length at all",
          fix: "give at least one phase a positive length in seconds or as a timed movement",
        });
      return motionMannerTime(motionClockSequence(phases), modifiers, spans());
    },
    () => ({
      modifiers,
      manner: spans(),
      spans: [
        { opening: MOTION_CLOCK_START, duration: 0 },
        ...lengths.map(({ opening }, index) => ({ opening, index })),
      ],
    }),
  );
  return readAuthoredHumanPhases(clock, {
    aliases: prepareHumanPhaseAliases(
      "names",
      props.names ?? {},
      clock,
      [],
      (instant: string): string => instant,
    ),
    silent,
    uses,
  });
}
