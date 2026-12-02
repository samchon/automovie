import assert from "node:assert/strict";

import {
  AutoMovieEngineComposition,
  AutoMovieEngineSchedule,
} from "@automovie/engine";
import type {
  IAutoMovieIntent,
  IAutoMovieIntentTiming,
  IAutoMovieScheduleLaws,
} from "@automovie/interface";

/**
 * An anchor exposes its realized cues while retaining the placed plan.
 *
 * Scenarios:
 *
 * 1. A cutoff at 1.25 s keeps its exact mark and discards later marks.
 * 2. A bare alignment falls back to the action start when its contact is lost.
 *    Naming the end takes the cutoff, and an anchored cut can use its mark.
 * 3. A law failure keeps its payload and the requesting placement's location.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the realized cutoff, omitted events and callback error location.
 * @evidence contracts/development/testing.md#behavioral-verification Resolves an anchored parallel schedule with a typed clock and a reported realized end, then checks the placed entries and failure results.
 * @evidence contracts/development/testing.md#independent-expectations The original clock places marks at 1.25 and 3 seconds and contact at 2 seconds. The cutoff includes the first mark, excludes later events and leaves the original four-second plan intact.
 */
export function test_engine_composition_schedule_realized_anchor(): void {
  const lead: IAutoMovieIntent = {
    subject: "lead",
    capability: "lead",
    anchor: "carrier",
  };
  const follower: IAutoMovieIntent = { subject: "follower", capability: "wait" };
  const last: IAutoMovieIntent = {
    subject: "last",
    capability: "wait",
    until: { type: "anchor-event", of: "carrier", event: "mark" },
  };
  const laws: IAutoMovieScheduleLaws = {
    timing: (intent: IAutoMovieIntent): IAutoMovieIntentTiming =>
      intent === lead
        ? {
            duration: 4,
            contact: "contact",
            events: [
              { name: "mark", time: 1.25 },
              { name: "contact", time: 2 },
              { name: "mark", time: 3 },
            ],
          }
        : { duration: 2 },
    realizedEnd: (entry) => (entry.intent === lead ? 1.25 : undefined),
  };
  const schedule = AutoMovieEngineSchedule.resolve(
    AutoMovieEngineComposition.parallel(
      lead,
      AutoMovieEngineComposition.at("carrier", follower, 0),
      AutoMovieEngineComposition.at(
        "carrier",
        { ...follower, subject: "closing" },
        0,
        { event: "end" },
      ),
      last,
    ),
    laws,
  );
  assert.equal(
    schedule.entries.find((entry) => entry.intent === follower)?.start,
    0,
  );
  assert.equal(
    schedule.entries.find((entry) => entry.subject === "closing")?.start,
    1.25,
  );
  assert.equal(
    schedule.entries.find((entry) => entry.intent === last)?.end,
    1.25,
  );
  const original = schedule.entries.find((entry) => entry.intent === lead);
  assert.ok(original);
  assert.equal(original.end, 4);
  assert.equal(original.contact, 2);
  assert.equal(original.events?.[2]?.time, 3);

  const alignment = AutoMovieEngineComposition.at("carrier", follower, 0, {
    event: "mark",
    index: 1,
  });
  const composition = AutoMovieEngineComposition.parallel(lead, alignment);
  const missing = AutoMovieEngineSchedule.resolveResult(composition, laws);
  assert.ok(!missing.success && missing.type === "schedule");
  assert.equal(missing.error.code, "index");
  assert.equal(missing.site.ordinal, 1);
  assert.equal(missing.site.placement, alignment);

  const payload = new Error("The production could not read its closing second");
  const failed = AutoMovieEngineSchedule.resolveResult(composition, {
    ...laws,
    realizedEnd: (): never => {
      throw payload;
    },
  });
  assert.ok(!failed.success && failed.type === "callback");
  assert.equal(failed.axis, "realizedEnd");
  assert.equal(failed.error, payload);
  assert.equal(failed.site.placement, alignment);
  assert.equal(failed.site.slot, 1);
  assert.equal(failed.site.start, 0);
  assert.equal(failed.site.ordinal, 1);
}
