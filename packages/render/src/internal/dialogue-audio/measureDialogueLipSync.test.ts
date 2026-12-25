import type {
  IAutoMovieDialogueLipSync,
  IAutoMovieDialogueSpeakerBinding,
  IAutoMovieMixFilmSound,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createDialogueReceiptFixture } from "../test/engine/createDialogueReceiptFixture";
import { measureDialogueLipSync } from "./measureDialogueLipSync";

/** Frame 0 silent, frame 1 full scale: 2,000 samples per frame at 24 fps. */
const SAMPLES: Float32Array = new Float32Array(4000).fill(0).fill(1, 2000);

const LINE: IAutoMovieMixFilmSound.ILine = {
  line: { id: "l", text: "hello", language: "en", speaker: "ann", startFrame: 0, endFrame: 2 },
  receipt: createDialogueReceiptFixture({ line: "l", text: "hello", samples: SAMPLES, sampleRate: 48_000 }).receipt,
  samples: SAMPLES,
};

function measure(
  speakers: readonly IAutoMovieDialogueSpeakerBinding[],
  drawn: readonly (readonly (number | null)[] | undefined)[],
): IAutoMovieDialogueLipSync[] {
  return measureDialogueLipSync({
    lines: [LINE], speakers, plan: { fps: 24, sampleRate: 48_000, totalFrames: 4 }, drawn,
  });
}

describe("measureDialogueLipSync", (): void => {
  test("leaves a line whose speaker is bound to nobody unmeasured with no actor", (): void => {
    assert.deepEqual(measure([{ speaker: "bob", actor: "b" }], [[0], [1]]), [
      { line: "l", actor: null, status: "unmeasured", reason: "speaker-not-bound" },
    ]);
  });

  test("measures every actor of a shared line from its own place among the bindings", (): void => {
    const results: IAutoMovieDialogueLipSync[] = measure(
      [{ speaker: "bob", actor: "b" }, { speaker: "ann", actor: "a" }, { speaker: "ann", actor: "c" }],
      [[1, 0, null], [0, 1, null], undefined, [0, 0, 1]],
    );
    assert.deepEqual(
      results.map((result): unknown[] => [result.actor, result.status, result.status === "measured" ? result.lagFrames : result.reason]),
      [["a", "measured", 0], ["c", "unmeasured", "voice-not-staged"]],
    );
    // Frame 2 drew nothing.
    assert.ok(results[0]!.status === "measured" && results[0]!.unread === 1);
  });

  test("a body that is seen on one frame alone gives no lag, not a mouth that opens there", (): void => {
    const [result] = measure([{ speaker: "ann", actor: "a" }], [undefined, [1], [null], undefined]);
    assert.ok(result?.status === "measured");
    assert.deepEqual([result.verdict, result.constant, result.unread], ["inconclusive", "channel", 3]);
  });
});
