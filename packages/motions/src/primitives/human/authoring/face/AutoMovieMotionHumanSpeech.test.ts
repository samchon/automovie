import type {
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionSpeechLine,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { here } from "../../../../internal/test/here";
import { humanPerformer, motionSession, readPerformance } from "../../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanSpeech } from "./AutoMovieMotionHumanSpeech";

const location = here();

/** Half a second of an open vowel between two silences. */
const LINE: IAutoMovieMotionSpeechLine = {
  line: "vowel",
  fps: 20,
  ranges: [
    { startFrame: 0, endFrame: 5, viseme: "sil" },
    { startFrame: 5, endFrame: 15, viseme: "aa" },
    { startFrame: 15, endFrame: 20, viseme: "sil" },
  ],
  words: [{ text: "ah", startFrame: 5, endFrame: 15 }],
  phrases: [],
};

/** A second and then a second and a half, with the line begun at one of them. */
const told = (start: "start" | "say"): IAutoMovieMotionHumanPlay => ({
  name: "told",
  law: {
    type: "human", timing: { type: "input" }, base: { type: "entered", props: {} },
    parts: [{ type: "inputs", name: "operations", over: ["base"] }], policy: {},
  },
  binding: {
    timing: { phases: [
      { name: "wait", length: 1, fixed: true },
      { name: "say", length: 1.5, fixed: true },
    ] },
    groups: { operations: [AutoMovieMotionHumanSpeech.speak({ start, speech: LINE })] },
  },
});

/** The open vowel the performer shows at a second. */
function reads(start: "start" | "say"): (second: number) => number {
  const prepared = motionSession().motion.author.prepare({
    type: "performance", id: "speech", location, performers: [humanPerformer(location, "a", [told(start)])],
  });
  if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
  return (second) => readPerformance(prepared.value, second).performers[0]!.motion!.visemes?.aa ?? 0;
}

describe("AutoMovieMotionHumanSpeech", () => {
  test("speak opens the mouth on the line's vowel, counted from the instant it starts on", () => {
    // The vowel lies from 0.25 to 0.75 s of the line.
    for (const [start, begins] of [["start", 0], ["say", 1]] as const) {
      const vowel = reads(start);
      assert.ok(vowel(begins + 0.5) > 0.5, `${start}: ${vowel(begins + 0.5)}`);
      for (const silent of [begins, begins + 1, 2.4])
        assert.ok(vowel(silent) < 0.05, `${start} at ${silent} s: ${vowel(silent)}`);
      const again = reads(start);
      for (const second of [begins, begins + 0.3, begins + 0.5, 2.4])
        assert.equal(again(second), vowel(second), `${start} at ${second} s`);
    }
  });
});
