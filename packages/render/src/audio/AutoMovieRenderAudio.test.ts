import { assert, describe, test } from "../../../../test/src/support/unit";
import { AutoMovieRenderAudio } from "../index";

describe("AutoMovieRenderAudio", (): void => {
  test("mixes film lines and cues into the 48 kHz stereo master", async (): Promise<void> => {
    function mix() {
      return AutoMovieRenderAudio.mixFilmSound({
        sound: { lines: [], cues: [], speakers: [] },
        frameRate: { numerator: 24, denominator: 1 },
        totalFrames: 24,
        read: async (path: string): Promise<Uint8Array> => {
          throw new Error(`unexpected read of ${path}`);
        },
      });
    }
    const first = await mix();
    assert.deepEqual(
      [first.plan.totalFrames, first.plan.cues, first.plan.dialogue, first.lines],
      [24, [], [], []],
      "plan",
    );
    assert.deepEqual(
      String.fromCharCode(...first.wav.subarray(0, 4)),
      "RIFF",
      "RIFF header",
    );
    const second = await mix();
    assert.deepEqual(
      [second.plan.inputFingerprint, second.sha256],
      [first.plan.inputFingerprint, first.sha256],
      "stable",
    );
  });

  test("plans dialogue mouth frames on the film clock", (): void => {
    const plan = AutoMovieRenderAudio.planDialogueMouths({
      lines: [],
      speakers: [],
      frameRate: { numerator: 30000, denominator: 1001 },
    });
    assert.deepEqual(plan.lines, [], "lines");
    assert.deepEqual(plan.fps, 30000 / 1001, "fps");
  });
});
