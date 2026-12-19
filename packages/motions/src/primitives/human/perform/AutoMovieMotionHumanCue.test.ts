import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreComposition, AutoMovieCoreSchedule } from "@automovie/core";
import type { IAutoMovieScheduleCue } from "@automovie/interface";

import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";
import { AutoMovieMotionHumanCue } from "./AutoMovieMotionHumanCue";

/** The cues' names and seconds, in order. */
function listed(cues: readonly IAutoMovieScheduleCue[]): string {
  return cues
    .map((cue: IAutoMovieScheduleCue): string => `${cue.name}@${cue.time}`)
    .join(" ");
}

/**
 * `AutoMovieMotionHumanCue` writes cue tracks in film seconds that the
 * engine's schedule readers consume. The per-track rules live with each track's
 * builder; these are the public edges.
 *
 * Scenarios:
 *
 * 1. A meter of one makes every beat a downbeat, and a single beat is one
 *    downbeat and one beat at its second, even at the least positive tempo.
 * 2. A fractional tempo from a negative start keeps phase and cue order, and
 *    the engine's indexed readers find the second beat and downbeat in it.
 * 3. A beat track past array capacity is refused before it is emitted.
 * 4. A saved section wave without its `type` reads distances on the wave's
 *    clock and seconds as given.
 */
describe("AutoMovieMotionHumanCue", () => {
  test("makes every beat a downbeat in one and a lone beat at its second", () => {
    assert.equal(
      listed(requireMotionValue(AutoMovieMotionHumanCue.beats({ bpm: 60, count: 2, meter: 1 }))),
      "downbeat@0 beat@0 downbeat@1 beat@1",
    );
    assert.equal(
      listed(requireMotionValue(AutoMovieMotionHumanCue.beats({ bpm: 100, count: 1, start: 2 }))),
      "downbeat@2 beat@2",
    );
    assert.equal(
      listed(
        requireMotionValue(AutoMovieMotionHumanCue.beats({ bpm: Number.MIN_VALUE, count: 1, start: 3 })),
      ),
      "downbeat@3 beat@3",
    );
  });

  test("keeps a fractional tempo's phase for the engine's indexed readers", () => {
    const shifted: IAutoMovieScheduleCue[] = requireMotionValue(AutoMovieMotionHumanCue.beats({
      bpm: 7.5,
      count: 3,
      start: -1,
      meter: 2,
    }));
    assert.equal(
      listed(shifted),
      "downbeat@-1 beat@-1 beat@7 downbeat@15 beat@15",
    );
    const composition = AutoMovieCoreComposition.parallel(
      ...["beat", "downbeat"].map((event) => AutoMovieCoreComposition.at(
        "pulse",
        AutoMovieCoreComposition.sequence({ subject: event, capability: "mark" }),
        0,
        { event, index: 1 },
      )),
    );
    const placed = AutoMovieCoreSchedule.resolveResult(composition, {
      cues: { pulse: shifted },
      timing: () => ({ success: true, value: { duration: 1 } }),
    });
    assert.ok(placed.success);
    assert.deepEqual(placed.value.entries.map((entry) => entry.start), [7, 15]);
  });

  test("refuses a beat track past array capacity before emitting it", () => {
    const failed = AutoMovieMotionHumanCue.beats({
      bpm: 60,
      count: 2 ** 32 - 1,
      meter: Number.MAX_SAFE_INTEGER,
    });
    assert.ok(!failed.success);
    assert.equal(failed.value, null);
    assert.equal(failed.errors[0]?.path, "count");
    assert.match(failed.errors[0]!.reason, /more cues than an array can/);
  });

  test("reads an untyped saved section wave by distance or by second", () => {
    assert.equal(
      listed(requireMotionValue(AutoMovieMotionHumanCue.sectionWave({ distances: [0, 2], start: 1, speed: 2 }))),
      "section@1 section@2",
    );
    assert.equal(
      listed(requireMotionValue(AutoMovieMotionHumanCue.sectionWave({ times: [1, 2] }))),
      "section@1 section@2",
    );
  });
});
