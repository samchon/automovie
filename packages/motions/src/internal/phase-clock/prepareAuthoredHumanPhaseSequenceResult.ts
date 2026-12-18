import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionClockPhase,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionManner,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IFixedHumanHandover } from "../action-preparation/IFixedHumanHandover";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import type { IHumanOperationScope } from "../motion-compiler/timing/IHumanOperationScope";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { IPhaseTiming } from "./IPhaseTiming";
import type { IPhaseTimingAxis } from "./IPhaseTimingAxis";
import type { IPhaseTimingLayout } from "./IPhaseTimingLayout";
import type { IPinnedPhaseSpan } from "./IPinnedPhaseSpan";
import { MOTION_CLOCK_END } from "./MOTION_CLOCK_END";
import { MOTION_CLOCK_START } from "./MOTION_CLOCK_START";
import { fixedPhaseLengths } from "./fixedPhaseLengths";
import { locatePhaseFailure } from "./locatePhaseFailure";
import { motionClockSequence } from "./motionClockSequence";
import { motionMannerTimeResult } from "./motionMannerTimeResult";
import { prepareHumanPhaseAliases } from "./prepareHumanPhaseAliases";
import { preparePhaseTiming } from "./preparePhaseTiming";
import { readAuthoredHumanPhases } from "./readAuthoredHumanPhases";
import { readMotionManner } from "./readMotionManner";

/**
 * Prepare the action's named phases together with any timing refusal.
 *
 * @param takeoff The takeoff each timed flight is layered over.
 */
export function prepareAuthoredHumanPhaseSequenceResult<
  Name extends string,
  Alias extends string = never,
>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanPhases.ISequence<Name, Alias>,
  admittedManner?: ReturnType<typeof readMotionManner>,
  takeoff?: IHumanOperationScope["takeoff"],
):IAutoMovieResult<IAutoMovieMotionHumanPhases<Name | "start" | "end" | Alias>, IAutoMovieMotionError, null> {
  const names: Set<string> = new Set();
  const lengths: IPhaseTimingAxis[] = [];
  const holds: string[] = [];
  const fixed: string[] = [];
  const silent: string[] = [];
  for (const [i, phase] of props.phases.entries()) {
    const name: string = phase.name;
    const reserved: boolean =
      name === MOTION_CLOCK_START || name === MOTION_CLOCK_END;
    if (reserved || names.has(name))
      return refuseHumanMotion({
        kind: "parameter",
        performer: context.subject,
        axis: `phases[${i}].name`,
        value: name,
        reason: reserved
          ? `"${name}" is an instant every clock has`
          : `"${name}" names an earlier phase too`,
        fix: "give each phase its own name other than start and end",
      }, context.offset);
    names.add(name);
    if (phase.still === true) holds.push(name);
    else if (phase.fixed === true) fixed.push(name);
    if (phase.event === false) silent.push(name);
    lengths.push({
      opening: name,
      axis: `phases[${i}].length`,
      length: phase.length,
    });
  }
  const manner: ReturnType<typeof readMotionManner> = admittedManner ?? readMotionManner(
    context,
    props.manner,
  );
  if (!manner.success) return locatePhaseFailure(context, manner);
  const modifiers: IAutoMovieMotionManner.IModifiers = manner.value;
  const spans: IAutoMovieMotionManner.ISpans = {
    holds,
    fixed: [...fixed, ...fixedPhaseLengths(lengths)],
  };
  // Re-reading a moving partner changes the measured distance. Settlement
  // must fit that distance inside the already placed approach and return.
  const handover: IFixedHumanHandover | undefined = context.handover;
  const placed: IPhaseTiming | undefined = handover?.placedSequence;
  const moving: boolean = handover?.fixed !== undefined && lengths.some((
    { length },
  ) =>
    typeof length === "object" && length !== null &&
    (length.type === "aimed" || length.type === "transport"),
  );
  const reuse: boolean = moving && placed !== undefined &&
    placed.clock.instants.length === lengths.length &&
    placed.clock.instants.every(({ name }, i) => name === lengths[i]!.opening);
  const timing: ReturnType<typeof preparePhaseTiming> = reuse
    ? { success: true, value: placed! }
    : preparePhaseTiming(
    context,
    lengths.map(
      (axis: IPhaseTimingAxis): IPhaseTimingAxis => ({
        ...axis,
        scaled: !spans.fixed!.includes(axis.opening),
      }),
    ),
    (
      durations: readonly number[],
    ): IAutoMovieResult<IAutoMovieMotionClock, IAutoMovieMotionError, null> => {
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
        return refuseHumanMotion({
          kind: "parameter",
          performer: context.subject,
          axis: "phases",
          value: props.phases.length,
          reason: "the phases have no length at all",
          fix: "give at least one phase a positive length in seconds or as a timed movement",
        }, context.offset);
      const sequence: ReturnType<typeof motionClockSequence> = motionClockSequence(phases, context.offset);
      if (!sequence.success) return sequence;
      return motionMannerTimeResult(sequence.value, modifiers, spans);
    },
    (): IPhaseTimingLayout => ({
      modifiers,
      manner: spans,
      spans: [
        { opening: MOTION_CLOCK_START, duration: 0 },
        ...lengths.map((
          { opening }: IPhaseTimingAxis,
          index: number,
        ): IPinnedPhaseSpan => ({ opening, index })),
      ],
    }),
    takeoff,
  );
  if (!timing.success)
    return locatePhaseFailure(context, withContactWarnings(timing, manner));
  const aliases: ReturnType<typeof prepareHumanPhaseAliases> =
    props.names === undefined
      ? { success: true, value: [] }
      : prepareHumanPhaseAliases(
          "names",
          props.names,
          timing.value.clock,
          [],
          (instant: string): string => instant,
        );
  const warnings: IAutoMovieMotionError[] = [
    ...(manner.warnings ?? []),
    ...(timing.warnings ?? []),
    ...(aliases.warnings ?? []),
  ];
  const notices: Pick<typeof timing, "warnings"> = warnings.length === 0
    ? {}
    : { warnings };
  if (!aliases.success)
    return locatePhaseFailure(context, { ...aliases, ...notices });
  if (moving && handover?.placing === true && handover.fixed !== undefined)
    (handover.fixed.sequences ??= []).push(timing.value);
  return {
    success: true,
    value: readAuthoredHumanPhases<Name | "start" | "end" | Alias>(
      timing.value.clock,
      {
        context,
        aliases: aliases.value,
        silent,
        uses: timing.value.uses,
      },
    ),
    ...notices,
  };
}
