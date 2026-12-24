import type { IAutoMovieMotionHumanCueTrack, IAutoMoviePerformanceReader } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { here } from "../../../internal/test/here";
import { motionSession } from "../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanCue } from "./AutoMovieMotionHumanCue";

/** Prepare unreferenced tracks as well as those driving actions. */
function prepare(track: IAutoMovieMotionHumanCueTrack) {
  return motionSession().motion.author.prepare({
    type: "performance", id: "score",
    location: here(),
    performers: [],
    cues: { score: track },
  });
}

function placed(track: IAutoMovieMotionHumanCueTrack): readonly IAutoMoviePerformanceReader.ICue[] {
  const result = prepare(track);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value.cues;
}

function listed(cues: readonly IAutoMoviePerformanceReader.ICue[]): string {
  return cues.map(({ event, filmSecond }) => `${event}@${filmSecond}`).join(" ");
}

function refusedAt(result: ReturnType<typeof prepare>, path: string): void {
  assert.ok(!result.success);
  const first = result.errors[0]!;
  assert.ok(first.path === path || first.path.endsWith("." + path), first.path);
  assert.ok(first.sources.length > 0);
}

describe("AutoMovieMotionHumanCue", () => {
  test("makes every beat a downbeat in one and a lone beat at its second", () => {
    assert.equal(
      listed(placed(AutoMovieMotionHumanCue.beats({ bpm: 60, count: 2, meter: 1 }))),
      "downbeat@0 beat@0 downbeat@1 beat@1",
    );
    assert.equal(
      listed(placed(AutoMovieMotionHumanCue.beats({ bpm: 100, count: 1, start: 2 }))),
      "downbeat@2 beat@2",
    );
    assert.equal(
      listed(
        placed(AutoMovieMotionHumanCue.beats({ bpm: Number.MIN_VALUE, count: 1, start: 3 })),
      ),
      "downbeat@3 beat@3",
    );
  });

  test("keeps a fractional tempo's phase from a negative start", () => {
    const shifted: readonly IAutoMoviePerformanceReader.ICue[] = placed(AutoMovieMotionHumanCue.beats({
      bpm: 7.5,
      count: 3,
      start: -1,
      meter: 2,
    }));
    assert.equal(
      listed(shifted),
      "downbeat@-1 beat@-1 beat@7 downbeat@15 beat@15",
    );
    assert.deepEqual(placed(AutoMovieMotionHumanCue.beats({ bpm: 7.5, count: 3, start: -1, meter: 2 })), shifted);
    assert.deepEqual(
      ["beat", "downbeat"].map((name) => shifted.filter((cue) => cue.event === name)[1]?.filmSecond),
      [7, 15],
    );
  });

  test("refuses a beat track past array capacity before emitting it", () => {
    const failed = prepare(AutoMovieMotionHumanCue.beats({
      bpm: 60,
      count: 0x1_0000_0000 - 1,
      meter: Number.MAX_SAFE_INTEGER,
    }));
    assert.ok(!failed.success);
    assert.equal(failed.value, null);
    refusedAt(failed, "count");
    assert.match(failed.errors[0]!.reason, /more cues than an array can/);
  });

  test("reads a section wave by distance or by second", () => {
    assert.equal(
      listed(placed(AutoMovieMotionHumanCue.sectionWave({ type: "metres", distances: [0, 2], start: 1, speed: 2 }))),
      "section@1 section@2",
    );
    assert.equal(
      listed(placed(AutoMovieMotionHumanCue.sectionWave({ type: "seconds", times: [1, 2] }))),
      "section@1 section@2",
    );
  });

  test("times a section wave by its speed and refuses a section out of order, a speed that is not positive or no section", () => {
    const wave = { type: "metres", distances: [0, 2], start: 1, speed: 4 } as const;
    const passed = placed(AutoMovieMotionHumanCue.sectionWave(wave));
    assert.equal(listed(passed), "section@1 section@1.5");
    assert.deepEqual(placed(AutoMovieMotionHumanCue.sectionWave(wave)), passed);
    const reversed = prepare(AutoMovieMotionHumanCue.sectionWave({ type: "metres", distances: [0, 4, 2], start: 1, speed: 2 }));
    assert.ok(!reversed.success);
    refusedAt(reversed, "distances[2]");
    assert.equal(listed(reversed.value?.cues ?? []), "section@1 section@3");
    const still = prepare(AutoMovieMotionHumanCue.sectionWave({ type: "metres", distances: [0, 2], start: 1, speed: 0 }));
    assert.ok(!still.success);
    refusedAt(still, "speed");
    assert.equal(still.value, null);
    const empty = prepare(AutoMovieMotionHumanCue.sectionWave({ type: "seconds", times: [] }));
    assert.ok(!empty.success);
    refusedAt(empty, "times");
  });

  test("places dialogue cues across lines, with id-local twins before later lines", () => {
    const lines = [
      { id: "answer", start: 3, end: 5, accents: [4], phrases: [4.5], marks: [{ name: "turn", time: 3.75 }] },
      { id: "question", start: 0, end: 2, accents: [0.5, 1.5] },
    ] as const;
    const track = placed(AutoMovieMotionHumanCue.dialogue(lines));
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
    assert.deepEqual(placed(AutoMovieMotionHumanCue.dialogue(lines)), track);
  });

  test("refuses a dialogue cue outside its line and keeps the complete lines before it", () => {
    const result = prepare(AutoMovieMotionHumanCue.dialogue([
      { id: "first", start: 0, end: 1, accents: [0.5] },
      { id: "second", start: 1, end: 2, phrases: [2.5] },
    ]));
    assert.ok(!result.success);
    refusedAt(result, "lines[1].phrases[0]");
    assert.equal(
      listed(result.value?.cues ?? []),
      "lineStart@0 first/lineStart@0 accent@0.5 first/accent@0.5 lineEnd@1 first/lineEnd@1",
    );
    const repeatedId = prepare(AutoMovieMotionHumanCue.dialogue([
      { id: "same", start: 0, end: 1 },
      { id: "same", start: 1, end: 2 },
    ]));
    assert.ok(!repeatedId.success);
    refusedAt(repeatedId, "lines[1].id");
    assert.equal(
      listed(repeatedId.value?.cues ?? []),
      "lineStart@0 same/lineStart@0 lineEnd@1 same/lineEnd@1",
    );
    const markWithoutId = prepare(AutoMovieMotionHumanCue.dialogue([
      { start: 0, end: 1, marks: [{ name: "point", time: 0.5 }] },
    ]));
    assert.ok(!markWithoutId.success);
    refusedAt(markWithoutId, "lines[0].marks[0]");
  });

  test("refuses a dialogue mark that repeats or falls outside its line", () => {
    const repeated = prepare(AutoMovieMotionHumanCue.dialogue([
      {
        id: "line",
        start: 0,
        end: 1,
        marks: [{ name: "beat", time: 0.25 }, { name: "beat", time: 0.75 }],
      },
    ]));
    assert.ok(!repeated.success);
    refusedAt(repeated, "lines[0].marks[1].name");
    assert.equal(repeated.value, null);
    const outside = prepare(AutoMovieMotionHumanCue.dialogue([
      { id: "line", start: 0, end: 1, marks: [{ name: "beat", time: 1.25 }] },
    ]));
    assert.ok(!outside.success);
    refusedAt(outside, "lines[0].marks[0].time");
    assert.deepEqual(placed(AutoMovieMotionHumanCue.dialogue([])), []);
  });

  test("orders commands by execution time and places each caution before it, refusing an overlapped caution", () => {
    const track = placed(AutoMovieMotionHumanCue.orders([
      { word: "halt", time: 5, caution: 1 },
      { word: "march", time: 2 },
      { word: "left", time: 3, caution: 0.5 },
    ]));
    assert.equal(
      listed(track),
      "march@2 leftCaution@2.5 left@3 haltCaution@4 halt@5",
    );
    assert.deepEqual(
      placed(AutoMovieMotionHumanCue.orders([
        { word: "halt", time: 5, caution: 1 },
        { word: "march", time: 2 },
        { word: "left", time: 3, caution: 0.5 },
      ])),
      track,
    );
    const cascade = prepare(AutoMovieMotionHumanCue.orders([
      { word: "march", time: 2 },
      { word: "halt", time: 3, caution: 1.5 },
    ]));
    assert.ok(!cascade.success);
    refusedAt(cascade, "orders[1].caution");
    assert.equal(listed(cascade.value?.cues ?? []), "march@2");
    const negative = prepare(AutoMovieMotionHumanCue.orders([
      { word: "halt", time: 1, caution: 0 },
    ]));
    assert.ok(!negative.success);
    refusedAt(negative, "orders[0].caution");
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
    const all = placed(AutoMovieMotionHumanCue.instants(source));
    assert.equal(listed(all), "lead@0.5 pass@0.5 heel@1.5 heel@2.25");
    assert.deepEqual(placed(AutoMovieMotionHumanCue.instants(source)), all);
    assert.equal(listed(placed(AutoMovieMotionHumanCue.instants(source, ["heel"]))), "heel@1.5 heel@2.25");
    assert.deepEqual(placed(AutoMovieMotionHumanCue.instants(source, ["absent"])), []);
    assert.deepEqual(placed(AutoMovieMotionHumanCue.instants({ instants: [] })), []);
  });
});
