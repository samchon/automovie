import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionPhasesAt,
  IAutoMovieMotionPhasesCycleSpan,
} from "@automovie/interface";

import type { IPhaseTiming } from "./IPhaseTiming";
import type { IPhaseTimingAnchor } from "./IPhaseTimingAnchor";
import type { IPhaseTimingAxis } from "./IPhaseTimingAxis";
import type { IPhaseTimingLayout } from "./IPhaseTimingLayout";
import type { IPhaseTimingMeasured } from "./IPhaseTimingMeasured";
import { measurePhaseLength } from "./measurePhaseLength";
import { placePinnedPhaseDurations } from "./placePinnedPhaseDurations";
import { preparePhaseOpenings } from "./preparePhaseOpenings";
import { preparePhaseTimingAnchor } from "./preparePhaseTimingAnchor";

/**
 * A clock built from the phases' seconds, its anchors checked at their openings.
 * Authored pins depend on the preceding spans. Cycle readers also observe the
 * provisional openings, so their original iteration remains in order.
 *
 * Pin prefix accumulation follows OpenTimelineIO's linear child-range layout
 * (`AcademySoftwareFoundation/OpenTimelineIO`, Apache-2.0,
 * `src/opentimelineio/track.cpp:206-256`, `Track::range_of_child_at_index`).
 *
 * @param context The action's context.
 * @param lengths Each phase's length and axis, in order.
 * @param build The clock of the phases' seconds.
 * @param layout The spans and manner pins are placed against.
 * @returns The clock and the variation reads its phases made.
 */
export function preparePhaseTiming(
  context: IAutoMovieMotionHumanActionContext,
  lengths: readonly IPhaseTimingAxis[],
  build: (durations: readonly number[]) => IAutoMovieMotionClock,
  layout: () => IPhaseTimingLayout,
): IPhaseTiming {
  // Each phase's anchor, none for a phase of its own length.
  const anchors: readonly (IPhaseTimingAnchor | undefined)[] = lengths.map(
    (axis: IPhaseTimingAxis): IPhaseTimingAnchor | undefined =>
      preparePhaseTimingAnchor(context, axis),
  );
  const count: number = anchors.filter(
    (anchor: IPhaseTimingAnchor | undefined): boolean => anchor !== undefined,
  ).length;
  const pins: Map<number, number> | undefined =
    count !== 0 &&
    anchors.every((anchor): boolean => anchor === undefined || anchor.pin !== undefined)
      ? new Map()
      : undefined;
  // A range drawn again is its next trial: each phase counts the earlier
  // phases that drew the same range key.
  const drawn: Map<string, number> = new Map();
  const repeats: readonly number[] = lengths.map(
    (axis: IPhaseTimingAxis): number => {
      const length: IAutoMovieMotionHumanPhases.Length = axis.length;
      if (typeof length === "number" || length.type !== "range") return 0;
      const repeat: number = drawn.get(length.range.key) ?? 0;
      drawn.set(length.range.key, repeat + 1);
      return repeat;
    },
  );
  // Opaque cycle callbacks still read each provisional opening in order.
  const first: readonly IPhaseTimingMeasured[] = lengths.map(
    (axis: IPhaseTimingAxis, i: number): IPhaseTimingMeasured => {
      const anchor: IPhaseTimingAnchor | undefined = anchors[i];
      if (pins !== undefined && anchor?.pin !== undefined) {
        const time: number = anchor.pin.time;
        pins.set(i, time);
        return { duration: Math.max(0, time), uses: [] };
      }
      return anchor !== undefined
        ? { duration: anchor.measure(0), uses: [] }
        : measurePhaseLength(
            context,
            axis.axis,
            axis.length as Exclude<
              IAutoMovieMotionHumanPhases.Length,
              IAutoMovieMotionPhasesCycleSpan | IAutoMovieMotionPhasesAt
            >,
            repeats[i],
          );
    },
  );
  let durations: readonly number[] = first.map(
    (phase: IPhaseTimingMeasured): number => phase.duration,
  );
  const prepared: readonly number[] | undefined =
    pins === undefined
      ? undefined
      : placePinnedPhaseDurations(layout(), durations, pins);
  let clock: IAutoMovieMotionClock = build(prepared ?? durations);
  if (prepared === undefined && count !== 0) {
    // Each pass lays the openings out from the durations instead of building
    // the clock, and reads an anchor again only where its opening moved: a
    // reading at the same second returns the same length, so the provisional
    // readings, refusals included, stay those of a rebuilt clock.
    const open: (durations: readonly number[]) => readonly number[] | undefined =
      preparePhaseOpenings(layout(), lengths.length);
    let built: IAutoMovieMotionClock | undefined = clock;
    let openings: readonly number[] = lengths.map(
      (axis: IPhaseTimingAxis): number => clock.time(axis.opening),
    );
    const read: (number | undefined)[] = [];
    const measured: number[] = [];
    for (let pass: number = 0; pass < count; ++pass) {
      const next: readonly number[] = durations.map(
        (duration: number, i: number): number => {
          const anchor: IPhaseTimingAnchor | undefined = anchors[i];
          if (anchor === undefined) return duration;
          const at: number = openings[i]!;
          if (!Object.is(read[i], at)) {
            read[i] = at;
            measured[i] = anchor.measure(at);
          }
          return measured[i]!;
        },
      );
      const changed: boolean = next.some(
        (value: number, i: number): boolean => value !== durations[i],
      );
      if (!changed) break;
      durations = next;
      const laid: readonly number[] | undefined = open(durations);
      if (laid !== undefined) {
        built = undefined;
        openings = laid;
      } else {
        const rebuilt: IAutoMovieMotionClock = build(durations);
        built = rebuilt;
        openings = lengths.map(
          (axis: IPhaseTimingAxis): number => rebuilt.time(axis.opening),
        );
      }
    }
    clock = built ?? build(durations);
  }
  anchors.forEach((anchor: IPhaseTimingAnchor | undefined, i: number): void =>
    anchor?.check(clock.time(lengths[i]!.opening)),
  );
  return {
    clock,
    uses: first.flatMap(
      (phase: IPhaseTimingMeasured): readonly IAutoMovieMotionHumanVariation.IUse[] =>
        phase.uses,
    ),
  };
}
