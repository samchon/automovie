import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieDialogueLipSync,
  IAutoMovieDialogueMouthTrack,
  IAutoMovieDrawnMouth,
  IAutoMovieMixFilmSound,
} from "@automovie/interface";

import { createDialogueReceiptFixture } from "../test/engine/createDialogueReceiptFixture";
import { measureDialogueLipSync } from "./measureDialogueLipSync";

/** Frame 0 silent, frame 1 full scale: 2,000 samples per frame at 24 fps. */
const SAMPLES: Float32Array = new Float32Array(4000).fill(0).fill(1, 2000);

function entry(id: string): IAutoMovieMixFilmSound.ILine {
  return {
    line: { id, text: "hello", language: "en", speaker: "ann", startFrame: 0, endFrame: 2 },
    receipt: createDialogueReceiptFixture({ line: id, text: "hello", samples: SAMPLES, sampleRate: 48_000 }).receipt,
    samples: SAMPLES,
  };
}

function planned(
  line: string,
  ranges: IAutoMovieDialogueMouthTrack.ILine["ranges"],
): IAutoMovieDialogueMouthTrack.ILine {
  return { line, actor: "a", startFrame: 0, endFrame: 2, jaw: [0, 1], ranges };
}

const PLAN = { fps: 24, sampleRate: 48_000 as const, totalFrames: 4 };

function measure(
  track: IAutoMovieDialogueMouthTrack.ILine[],
  drawn: (readonly IAutoMovieDrawnMouth[] | undefined)[],
  lines: IAutoMovieMixFilmSound.ILine[] = [entry("l")],
): IAutoMovieDialogueLipSync[] {
  return measureDialogueLipSync({ lines, track: { fps: 24, lines: track }, plan: PLAN, drawn });
}

describe("measureDialogueLipSync", (): void => {
  test("leaves a line whose speaker the track did not bind unmeasured with no actor", (): void => {
    assert.deepEqual(measure([], []), [
      { line: "l", actor: null, status: "unmeasured", reason: "speaker-not-bound" },
    ]);
  });

  test("measures every actor of a shared line from its own mouth", (): void => {
    const results = measure(
      [planned("l", []), { ...planned("l", []), actor: "b" }],
      [
        [{ actor: "a", visemes: { sil: 1 } }],
        [{ actor: "a", visemes: { aa: 1 } }],
      ],
    );
    assert.deepEqual(
      results.map((result) => [result.line, result.actor, result.status]),
      [["l", "a", "measured"], ["l", "b", "unmeasured"]],
    );
  });

  test("calls a line without phoneme ranges an envelope jaw without reading the drawing", (): void => {
    assert.deepEqual(measure([planned("l", null)], [[{ actor: "a", visemes: { aa: 1 } }]]), [
      { line: "l", actor: "a", status: "unmeasured", reason: "envelope-jaw" },
    ]);
  });

  test("tells an envelope-only drawing from an undrawn mouth inside the speech span", (): void => {
    const ranges: IAutoMovieDialogueMouthTrack.ILine["ranges"] = [];
    assert.deepEqual(measure([planned("l", ranges)], [[{ actor: "a", jaw: 0.4 }]]), [
      { line: "l", actor: "a", status: "unmeasured", reason: "envelope-jaw" },
    ]);
    // Another actor's visemes and visemes after the span do not count.
    assert.deepEqual(
      measure([planned("l", ranges)], [[{ actor: "b", visemes: { aa: 1 } }], undefined, [{ actor: "a", visemes: { aa: 1 } }]]),
      [{ line: "l", actor: "a", status: "unmeasured", reason: "mouth-not-drawn" }],
    );
  });

  test("measures no lag when the drawn jaw opens on the loud frame", (): void => {
    const [result] = measure(
      [planned("l", [])],
      [[{ actor: "a", visemes: { sil: 1 } }], [{ actor: "a", visemes: { aa: 1 } }]],
    );
    assert.equal(result?.status, "measured");
    assert.equal(result?.actor, "a");
    assert.equal(result?.status === "measured" ? result?.lagFrames : null, 0);
  });
});
