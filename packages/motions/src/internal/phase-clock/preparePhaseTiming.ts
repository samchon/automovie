import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionCycle,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionPhasesAt,
  IAutoMovieMotionPhasesCycleSpan,
} from "@automovie/interface";

import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IPhaseTimingAxis } from "./IPhaseTimingAxis";
import type { IPhaseTimingLayout } from "./IPhaseTimingLayout";
import { admitPhaseDuration } from "./admitPhaseDuration";
import { placePinnedPhaseDurations } from "./placePinnedPhaseDurations";
import { readScaledPhaseLength } from "./readScaledPhaseLength";

/**
 * A phase whose length depends on the second it opens at: a cycle span, or a
 * phase pinned to end at a second.
 */
interface IAnchored {
  readonly pin?: IAutoMovieMotionPhasesAt;

  /**
   * The phase's seconds when it opens at an action second, never negative.
   */
  measure: (opening: number) => number;

  /**
   * Refuses the phase when it cannot open at that action second.
   */
  check: (opening: number) => void;
}

/**
 * A clock built from the phases' seconds, its anchors checked at their openings.
 * Authored pins depend on the preceding spans. Cycle readers also observe the
 * provisional openings, so their original iteration remains in order.
 */
export function preparePhaseTiming(
  context: IAutoMovieMotionHumanActionContext,
  lengths: readonly IPhaseTimingAxis[],
  build: (durations: readonly number[]) => IAutoMovieMotionClock,
  layout: () => IPhaseTimingLayout,
): IPhaseTiming {
  // Each phase's anchor, none for a phase of its own length.
  const anchors: readonly (IAnchored | undefined)[] = lengths.map(
    (axis: IPhaseTimingAxis): IAnchored | undefined => anchor(context, axis),
  );
  const count: number = anchors.filter(
    (anchor: IAnchored | undefined): boolean => anchor !== undefined,
  ).length;
  const pins: Map<number, number> | undefined =
    count !== 0 &&
    anchors.every((anchor): boolean => anchor === undefined || anchor.pin !== undefined)
      ? new Map()
      : undefined;
  // Opaque cycle callbacks still read each provisional opening in order.
  const first: readonly IMeasured[] = lengths.map(
    (axis: IPhaseTimingAxis, i: number): IMeasured => {
      const anchor: IAnchored | undefined = anchors[i];
      if (pins !== undefined && anchor?.pin !== undefined) {
        const time: number = anchor.pin.time;
        pins.set(i, time);
        return { duration: Math.max(0, time), uses: [] };
      }
      return anchor !== undefined
        ? { duration: anchor.measure(0), uses: [] }
        : measured(
            context,
            axis.axis,
            axis.length as Exclude<
              IAutoMovieMotionHumanPhases.Length,
              IAutoMovieMotionPhasesCycleSpan | IAutoMovieMotionPhasesAt
            >,
          );
    },
  );
  let durations: readonly number[] = first.map(
    (phase: IMeasured): number => phase.duration,
  );
  const prepared: readonly number[] | undefined =
    pins === undefined ? undefined : placePinnedPhaseDurations(layout(), durations, pins);
  let clock: IAutoMovieMotionClock = build(prepared ?? durations);
  if (prepared === undefined)
    for (let pass: number = 0; pass < count; ++pass) {
      const next: readonly number[] = durations.map(
        (duration: number, i: number): number =>
          anchors[i]?.measure(clock.time(lengths[i]!.opening)) ?? duration,
      );
      const changed: boolean = next.some(
        (value: number, i: number): boolean => value !== durations[i],
      );
      durations = next;
      if (!changed) break;
      clock = build(durations);
    }
  anchors.forEach((anchor: IAnchored | undefined, i: number): void =>
    anchor?.check(clock.time(lengths[i]!.opening)),
  );
  return {
    clock,
    uses: first.flatMap(
      (phase: IMeasured): readonly IAutoMovieMotionHumanVariation.IUse[] =>
        phase.uses,
    ),
  };
}

/** A clock and the variation reads its phases made. */
interface IPhaseTiming {
  clock: IAutoMovieMotionClock;
  uses: readonly IAutoMovieMotionHumanVariation.IUse[];
}

/** A phase's seconds and the variation reads they made. */
interface IMeasured {
  duration: number;
  uses: readonly IAutoMovieMotionHumanVariation.IUse[];
}

/**
 * A phase's anchor: a cycle span's or a pinned phase's, none for a length of
 * its own.
 */
function anchor(
  context: IAutoMovieMotionHumanActionContext,
  axis: IPhaseTimingAxis,
): IAnchored | undefined {
  const length: IAutoMovieMotionHumanPhases.Length = axis.length;
  if (typeof length !== "object") return undefined;
  if (length.type === "cycle") {
    const spanned: (start: number) => number = prepareSpan(
      axis.axis,
      length,
      cycle(context, axis.axis, length),
    );
    const offset: number = context.offset;
    return {
      measure: (opening: number): number => spanned(offset + opening),
      check: (): void => {},
    };
  }
  if (length.type === "at")
    return {
      pin: length,
      measure: (opening: number): number =>
        Math.max(0, length.time - opening),
      check: (opening: number): void => {
        if (length.time < opening - 1e-9)
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: axis.axis,
            value: length,
            feasible: {
              kind: "range",
              minimum: opening,
              maximum: null,
              unit: "s",
            },
            reason: `the phase is pinned to end at ${length.time} s but opens at ${opening} s`,
            fix: "pin the phase to a second after it opens, or shorten the phases before it",
          });
      },
    };
  return undefined;
}

/**
 * A length's seconds other than an anchored phase's: as given; the
 * performer's time for an aimed or a free-space movement; or a declared range
 * read at the performer's skill, with every range read. A negative second is
 * refused on its axis.
 */
function measured(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  length: Exclude<
    IAutoMovieMotionHumanPhases.Length,
    IAutoMovieMotionPhasesCycleSpan | IAutoMovieMotionPhasesAt
  >,
): IMeasured {
  if (typeof length === "number")
    return { duration: admitPhaseDuration(axis, length), uses: [] };
  if (length.type === "range") {
    const read: IAutoMovieMotionHumanVariation.IQuantified =
      AutoMovieMotionHumanVariation.quantity(context, { range: length.range });
    return { duration: admitPhaseDuration(axis, read.value), uses: [read.use] };
  }
  if (length.type === "scaled")
    return { duration: readScaledPhaseLength(context, axis, length), uses: [] };
  if (length.type === "action-tempo")
    return { duration: admitPhaseDuration(axis, length.seconds * (context.tempo ?? 1)), uses: [] };
  const timed: IAutoMovieMotionHumanVariation.IAccurate =
    length.type === "aimed"
      ? AutoMovieMotionHumanVariation.accuracy(context, {
          distance: length.reach,
          target: length.target,
        })
      : AutoMovieMotionHumanVariation.transport(context, {
          distance: length.reach,
          target: 0,
        });
  return { duration: timed.duration, uses: timed.uses };
}

/**
 * The cycle a span reads, refused as `participant` when the context reads no
 * entity or the entity publishes no such cycle, and its shares refused when
 * the span does not close after it opens.
 */
function cycle(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  span: IAutoMovieMotionPhasesCycleSpan,
): IAutoMovieMotionCycle {
  if (!(span.end > span.start))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: `${axis}.end`,
      value: span.end,
      feasible: {
        kind: "range",
        minimum: span.start,
        maximum: null,
        unit: "",
        open: "minimum",
      },
      reason: `the span closes at share ${span.end}, not after it opens at ${span.start}`,
      fix: "close the span at a cycle share above the one it opens at",
    });
  const found: IAutoMovieMotionCycle | undefined = context
    .entity?.(span.entity)
    .cycle(span.cycle);
  if (found === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis,
      value: span,
      reason:
        context.entity === undefined
          ? "the action's context reads no entity"
          : `"${span.entity}" publishes no cycle "${span.cycle}"`,
      fix: "give the phase in seconds, or perform it beside an entity that publishes the cycle",
    });
  return found;
}

/**
 * A cycle span's seconds from a film second: until the cycle, having reached
 * `start` at or after that second, reaches `end`. The cycle's unwrapped turns
 * (completed cycles plus phase) are inverted by Newton steps on its period,
 * exact at once for a constant period.
 */
function prepareSpan(
  axis: string,
  spec: IAutoMovieMotionPhasesCycleSpan,
  read: IAutoMovieMotionCycle,
): (start: number) => number {
  // The cycles turned by a second: completed cycles plus the phase.
  function turns(t: number): number {
    return read.count(t) + read.phase(t);
  }
  return (start: number): number => {
    const target: number = Math.ceil(turns(start) - spec.start - 1e-9) + spec.end;
    let t: number = start;
    for (let i: number = 0; i < NEWTON; ++i) {
      const left: number = target - turns(t);
      if (Math.abs(left) <= 1e-12) break;
      t += left * read.period(t);
    }
    // A stopped cycle's period is infinite, so Newton steps past every second.
    if (t === Infinity)
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis,
        value: spec,
        reason: `the cycle "${spec.cycle}" of "${spec.entity}" stops before reaching share ${spec.end}`,
        fix: "give the phase in seconds, or end it within the cycle's turning",
      });
    return t - start;
  };
}

/** Maximum Newton iterations for a cycle span. */
const NEWTON: number = 16;
