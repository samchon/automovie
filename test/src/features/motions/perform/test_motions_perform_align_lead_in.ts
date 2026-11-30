import type {
  IAutoMovieComposition,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { HumanPerformanceSchedule } from "../../../../../packages/motions/src/perform/internal/HumanPerformanceSchedule";
import { standingPerformanceState } from "../../internal/fixtures/standingPerformanceState";
import { nclose } from "../../internal/nclose";

/**
 * An action synced by its own instant enters through its performer's lead-in at
 * the start the alignment settles on, and the lead-in's cut table is read
 * there, not at the unaligned target.
 *
 * A 2.3 s `tread` lead-in may be cut into `block` over [0, raise], its `raise`
 * event at share 0.25 (0.575 s). `block` reaches its `arrive` 1.25 s after it
 * starts and holds 0.25 s more. The composition treads, then syncs `block`'s
 * `arrive` to a bell's beat.
 *
 * Scenarios:
 *
 * 1. With the beat at 1.6 s, `block` starts at 0.35 s, share 0.152 of the tread
 *    and inside its window, though the beat itself lies at share 0.696, past
 *    `raise`: `arrive` falls on 1.6 s and the tread plays until 0.35 s.
 * 2. The alignment plans `block` once at the beat and once at its start, and the
 *    placement keeps the second plan.
 * 3. With the beat at 2 s, `block` would start at 0.75 s, share 0.326, past
 *    `raise`: the cut is refused at that share, its window listed.
 */
export async function test_motions_perform_align_lead_in(): Promise<void> {
  const { state } = await standingPerformanceState();
  const performer = state.performers[0]!;
  const starts: number[] = [];
  const tread: IAutoMovieMotionHumanActionLaw = {
    name: "tread",
    interrupts: {
      block: [
        { window: { start: 0, end: "raise" }, kind: "inertialize", entry: 0 },
      ],
    },
    plan: (
      context: IAutoMovieMotionHumanActionContext,
    ): IAutoMovieMotionHumanActionPlan => ({
      duration: TREAD,
      events: [{ name: "raise", share: RAISE }],
      contacts: [],
      posture: () => context.entry.posture,
    }),
  };
  const block: IAutoMovieMotionHumanActionLaw = {
    name: "block",
    interrupts: {},
    plan: (
      context: IAutoMovieMotionHumanActionContext,
    ): IAutoMovieMotionHumanActionPlan => {
      starts.push(context.start);
      return {
        duration: LEAD + 0.25,
        events: [{ name: "arrive", share: LEAD / (LEAD + 0.25) }],
        contacts: [],
        posture: () => context.entry.posture,
      };
    },
  };
  function play(beat: number): AutoMovieMotionHumanPerformance {
    const composition: IAutoMovieComposition = {
      type: "sequence",
      parts: [
        {
          type: "intent",
          intent: { subject: performer.subject, capability: "tread" },
        },
        {
          type: "at",
          anchor: "bell",
          offset: 0,
          event: "beat",
          align: "arrive",
          part: {
            type: "intent",
            intent: { subject: performer.subject, capability: "block" },
          },
        },
      ],
    };
    return new AutoMovieMotionHumanPerformance({
      seed: "align-lead-in",
      performers: [performer],
      laws: [tread, block],
      cues: { bell: [{ name: "beat", seconds: beat }] },
      composition,
    });
  }

  // 1. Entered inside the window at the aligned start.
  const segments: readonly IAutoMovieMotionHumanSegment[] = play(1.6).segments(
    performer.subject,
  );
  const [lead, synced] = segments;
  const arrive: number =
    synced === undefined
      ? NaN
      : synced.start +
        synced.plan.events.find((e) => e.name === "arrive")!.share *
          synced.plan.duration;
  TestValidator.predicate(
    "block starts at 0.35 s, arrives on the beat, and the tread plays until it",
    segments.length === 2 &&
      synced !== undefined &&
      lead !== undefined &&
      nclose(synced.start, 0.35, HumanPerformanceSchedule.CUT) &&
      nclose(arrive, 1.6, HumanPerformanceSchedule.CUT) &&
      nclose(lead.end, synced.start, 1e-12),
  );

  // 2. One trial at the beat, one at the start; the placement keeps it.
  TestValidator.predicate(
    "block is planned at the beat and at its start only",
    starts.length === 2 &&
      nclose(starts[0]!, 1.6, 1e-12) &&
      nclose(starts[1]!, 0.35, HumanPerformanceSchedule.CUT),
  );

  // 3. The start itself past the window.
  const refused: unknown = ((): unknown => {
    try {
      play(2);
    } catch (error) {
      return error;
    }
    return undefined;
  })();
  TestValidator.predicate(
    "a start past raise is refused at its own share",
    refused instanceof AutoMovieMotionHumanRefusal &&
      refused.kind === "cut" &&
      refused.reason.includes(
        "tread cannot be cut into block at share 0.326",
      ) &&
      refused.reason.includes("[0, raise]"),
  );
}

/** The lead-in's duration, seconds. */
const TREAD: number = 2.3;

/** The share of the lead-in at its `raise` event. */
const RAISE: number = 0.25;

/** The time from `block`'s start to its `arrive`, seconds. */
const LEAD: number = 1.25;
