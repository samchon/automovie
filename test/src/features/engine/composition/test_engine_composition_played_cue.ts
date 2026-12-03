import {
  AutoMovieEngineComposition,
  AutoMovieEngineSchedule,
  AutoMovieEngineScheduleError,
} from "@automovie/engine";
import type {
  IAutoMovieIntent,
  IAutoMovieIntentTiming,
  IAutoMovieSchedule,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * Action anchors cue their played events on the film clock.
 *
 * Scenarios:
 *
 * 1. An uncut two-second action cues the responder at its second contact.
 * 2. A cut exactly at the first contact preserves that cue and planned timing.
 * 3. A cut before contact or selection of the abandoned second occurrence refuses.
 * 4. A distinct film-time cue track retains its authored cue.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes a complete action, a cut exactly at contact, an earlier cut, and a film-time track for the same planned second.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public resolver with typed action and cue-track inputs, and reads its placed entries or typed refusal.
 * @evidence contracts/development/testing.md#independent-expectations The fixture declares a two-second action and contact shares 0.25 and 0.75, so the expected event seconds are 0.5 and 1.5 by multiplication. Moving the cut before 0.5 removes both.
 */
export function test_engine_composition_played_cue(): void {
  const source: IAutoMovieIntent = {
    subject: "actor",
    capability: "sit",
    anchor: "seat",
  };
  const response: IAutoMovieIntent = {
    subject: "partner",
    capability: "respond",
  };
  function resolve(
    anchor: string,
    index: number,
    until?: IAutoMovieIntent["until"],
  ): IAutoMovieSchedule {
    return AutoMovieEngineSchedule.resolve(
      AutoMovieEngineComposition.sequence(
        { ...source, ...(until === undefined ? {} : { until }) },
        AutoMovieEngineComposition.at(anchor, response, 0, {
          event: "contact",
          index,
        }),
      ),
      {
        timing: (intent: IAutoMovieIntent): IAutoMovieIntentTiming =>
          intent.capability === "sit"
            ? {
                duration: 2,
                events: [
                  { name: "contact", time: 0.5 },
                  { name: "contact", time: 1.5 },
                ],
              }
            : { duration: 1 },
        cues: { "intended-seat": [{ name: "contact", time: 0.5 }] },
      },
    );
  }

  const full: IAutoMovieSchedule = resolve("seat", 1);
  TestValidator.equals("second played contact", full.entries[1]!.start, 1.5);
  const exact: IAutoMovieSchedule = resolve("seat", 0, {
    type: "event",
    event: "contact",
  });
  TestValidator.equals(
    "contact at the exact cut",
    exact.entries[1]!.start,
    0.5,
  );
  TestValidator.equals(
    "stored timing stays planned",
    exact.entries[0]!.events,
    [
      { name: "contact", time: 0.5 },
      { name: "contact", time: 1.5 },
    ],
  );

  let absent: boolean = false;
  try {
    resolve("seat", 0, { type: "share", ratio: 0.125 });
  } catch (error: unknown) {
    absent =
      error instanceof AutoMovieEngineScheduleError &&
      error.code === "event" &&
      error.of === "seat" &&
      !error.alternatives.includes("contact");
  }
  TestValidator.predicate("cut abandons the planned contact", absent);

  TestValidator.error("abandoned later occurrence has no index", () =>
    resolve("seat", 1, { type: "event", event: "contact" }),
  );
  const authored: IAutoMovieSchedule = resolve("intended-seat", 0, {
    type: "share",
    ratio: 0.125,
  });
  TestValidator.equals(
    "authored cue track is still usable",
    authored.entries[1]!.start,
    0.5,
  );
}
