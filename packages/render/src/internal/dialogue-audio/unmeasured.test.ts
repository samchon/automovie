import type {
  IAutoMovieDialogueLipSync,
  IAutoMovieDialogueMouthTrack,
  IAutoMovieMixFilmSound,
} from "@automovie/interface";

import { createDialogueReceiptFixture } from "../../../../../tooling/test-runner/src/support/engine/createDialogueReceiptFixture";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { unmeasured } from "./unmeasured";

test("records a bound line as unmeasured for its actor and reason", () => {
  const samples: Float32Array = new Float32Array([0, 0.5, -0.5, 0]);
  const entry: IAutoMovieMixFilmSound.ILine = {
    line: { id: "l1", text: "Hi.", language: "en", startFrame: 0, endFrame: 4 },
    receipt: createDialogueReceiptFixture({ line: "l1", text: "Hi.", samples, sampleRate: 24000 }).receipt,
    samples,
  };
  const planned: IAutoMovieDialogueMouthTrack.ILine = {
    line: "l1",
    actor: "ana",
    startFrame: 0,
    endFrame: 4,
    jaw: [0, 0.3, 0.3, 0],
    ranges: null,
  };
  const record: IAutoMovieDialogueLipSync = unmeasured(entry, planned, "mouth-not-drawn");
  assert.deepEqual(record, {
    line: "l1",
    actor: "ana",
    status: "unmeasured",
    reason: "mouth-not-drawn",
  });
  assert.equal(unmeasured(entry, planned, "envelope-jaw").status, "unmeasured");
});
