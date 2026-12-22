import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionSpeechLine,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanPerformer, motionSession, readPerformance } from "../../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanSpeech } from "./AutoMovieMotionHumanSpeech";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/face/AutoMovieMotionHumanSpeech.test.ts",
  line: 18,
  column: 3,
};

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

/** One second of silence, then a phase that starts the line. */
const TOLD: IAutoMovieMotionHumanPlay = {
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
    groups: { operations: [AutoMovieMotionHumanSpeech.speak({ start: "say", speech: LINE })] },
  },
};

describe("AutoMovieMotionHumanSpeech", () => {
  test("speak opens the mouth on the line's vowel, counted from the instant it starts on", () => {
    const [operation] = TOLD.binding!.groups!.operations!;
    assert.deepEqual(operation, { type: "speak", props: { start: "say", speech: LINE } });
    const prepared = motionSession().motion.author.prepare({
      type: "performance", id: "speech", location, performers: [humanPerformer(location, "a", [TOLD])],
    });
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    const jaw = (second: number): number =>
      readPerformance(prepared.value, second).performers[0]!.motion!.expression?.blendshapes
        ?.find(({ channel }) => channel === "jawOpen")?.weight ?? 0;
    assert.equal(jaw(0.5), 0);
    assert.ok(jaw(1.5) > jaw(0.5));
    assert.ok(jaw(1.5) > jaw(2.4));
  });
});
