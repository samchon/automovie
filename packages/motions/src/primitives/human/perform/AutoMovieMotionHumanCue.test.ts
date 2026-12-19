import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreComposition, AutoMovieCoreSchedule } from "@automovie/core";
import type { IAutoMovieScheduleCue } from "@automovie/interface";

import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";
import { readMotionFinding } from "../../../internal/test/motions/readMotionFinding";
import { AutoMovieMotionHumanCue } from "../../../index";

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

  test("times a section wave by its speed and refuses a section out of order, a speed that is not positive or no section", () => {
    assert.equal(
      listed(requireMotionValue(AutoMovieMotionHumanCue.sectionWave({ type: "metres", distances: [0, 2], start: 1, speed: 4 }))),
      "section@1 section@1.5",
    );
    const reversed = AutoMovieMotionHumanCue.sectionWave({ type: "metres", distances: [0, 4, 2], start: 1, speed: 2 });
    assert.ok(!reversed.success);
    assert.equal(readMotionFinding(reversed).path, "distances[2]");
    assert.equal(listed(reversed.value ?? []), "section@1 section@3");
    const still = AutoMovieMotionHumanCue.sectionWave({ type: "metres", distances: [0, 2], start: 1, speed: 0 });
    assert.ok(!still.success);
    assert.equal(readMotionFinding(still).path, "speed");
    assert.equal(still.value, null);
    const empty = AutoMovieMotionHumanCue.sectionWave({ type: "seconds", times: [] });
    assert.ok(!empty.success);
    assert.equal(readMotionFinding(empty).path, "times");
  });

  test("places dialogue cues across lines, with id-local twins before later lines", () => {
    const lines = [
      { id: "answer", start: 3, end: 5, accents: [4], phrases: [4.5], marks: [{ name: "turn", time: 3.75 }] },
      { id: "question", start: 0, end: 2, accents: [0.5, 1.5] },
    ] as const;
    const track = requireMotionValue(AutoMovieMotionHumanCue.dialogue(lines));
    assert.equal(
      listed(track),
      [
        "lineStart@0", "question/lineStart@0",
        "accent@0.5", "question/accent@0.5",
        "accent@1.5", "question/accent@1.5",
        "lineEnd@2", "question/lineEnd@2",
        "lineStart@3", "answer/lineStart@3",
        "answer/mark/turn@3.75",
        "accent@4", "answer/accent@4",
        "phraseEnd@4.5", "answer/phraseEnd@4.5",
        "lineEnd@5", "answer/lineEnd@5",
      ].join(" "),
    );
    assert.deepEqual(requireMotionValue(AutoMovieMotionHumanCue.dialogue(lines)), track);
  });

  test("refuses a dialogue cue outside its line and keeps the complete lines before it", () => {
    const result = AutoMovieMotionHumanCue.dialogue([
      { id: "first", start: 0, end: 1, accents: [0.5] },
      { id: "second", start: 1, end: 2, phrases: [2.5] },
    ]);
    assert.ok(!result.success);
    assert.equal(readMotionFinding(result).path, "lines[1].phrases[0]");
    assert.equal(
      listed(result.value ?? []),
      "lineStart@0 first/lineStart@0 accent@0.5 first/accent@0.5 lineEnd@1 first/lineEnd@1",
    );
    const repeatedId = AutoMovieMotionHumanCue.dialogue([
      { id: "same", start: 0, end: 1 },
      { id: "same", start: 1, end: 2 },
    ]);
    assert.ok(!repeatedId.success);
    assert.equal(readMotionFinding(repeatedId).path, "lines[1].id");
    assert.equal(
      listed(repeatedId.value ?? []),
      "lineStart@0 same/lineStart@0 lineEnd@1 same/lineEnd@1",
    );
    const markWithoutId = AutoMovieMotionHumanCue.dialogue([
      { start: 0, end: 1, marks: [{ name: "point", time: 0.5 }] },
    ]);
    assert.ok(!markWithoutId.success);
    assert.equal(readMotionFinding(markWithoutId).path, "lines[0].marks[0]");
  });

  test("refuses a dialogue mark that repeats or falls outside its line", () => {
    const repeated = AutoMovieMotionHumanCue.dialogue([
      {
        id: "line",
        start: 0,
        end: 1,
        marks: [{ name: "beat", time: 0.25 }, { name: "beat", time: 0.75 }],
      },
    ]);
    assert.ok(!repeated.success);
    assert.equal(readMotionFinding(repeated).path, "lines[0].marks[1].name");
    assert.equal(repeated.value, null);
    const outside = AutoMovieMotionHumanCue.dialogue([
      { id: "line", start: 0, end: 1, marks: [{ name: "beat", time: 1.25 }] },
    ]);
    assert.ok(!outside.success);
    assert.equal(readMotionFinding(outside).path, "lines[0].marks[0].time");
    assert.deepEqual(AutoMovieMotionHumanCue.dialogue([]), { success: true, value: [] });
  });

  test("orders commands by execution time and places each caution before it, refusing an overlapped caution", () => {
    const track = requireMotionValue(AutoMovieMotionHumanCue.orders([
      { word: "halt", time: 5, caution: 1 },
      { word: "march", time: 2 },
      { word: "left", time: 3, caution: 0.5 },
    ]));
    assert.equal(
      listed(track),
      "march@2 leftCaution@2.5 left@3 haltCaution@4 halt@5",
    );
    assert.deepEqual(
      AutoMovieMotionHumanCue.orders([
        { word: "halt", time: 5, caution: 1 },
        { word: "march", time: 2 },
        { word: "left", time: 3, caution: 0.5 },
      ]),
      { success: true, value: track },
    );
    const cascade = AutoMovieMotionHumanCue.orders([
      { word: "march", time: 2 },
      { word: "halt", time: 3, caution: 1.5 },
    ]);
    assert.ok(!cascade.success);
    assert.equal(readMotionFinding(cascade).path, "orders[1].caution");
    assert.equal(listed(cascade.value ?? []), "march@2");
    const negative = AutoMovieMotionHumanCue.orders([
      { word: "halt", time: 1, caution: 0 },
    ]);
    assert.ok(!negative.success);
    assert.equal(readMotionFinding(negative).path, "orders[0].caution");
    assert.equal(negative.value, null);
  });

  test("sorts published instants by time and keeps only the requested labels", () => {
    const source = {
      instants: [
        { label: "heel", time: 2.25 },
        { label: "lead", time: 0.5 },
        { label: "heel", time: 1.5 },
        { label: "pass", time: 0.5 },
      ],
    } as const;
    const all = AutoMovieMotionHumanCue.instants(source);
    assert.equal(listed(all), "lead@0.5 pass@0.5 heel@1.5 heel@2.25");
    assert.deepEqual(AutoMovieMotionHumanCue.instants(source), all);
    assert.equal(listed(AutoMovieMotionHumanCue.instants(source, ["heel"])), "heel@1.5 heel@2.25");
    assert.deepEqual(AutoMovieMotionHumanCue.instants(source, ["absent"]), []);
    assert.deepEqual(AutoMovieMotionHumanCue.instants({ instants: [] }), []);
  });
});
