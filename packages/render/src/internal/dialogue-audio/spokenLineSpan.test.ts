import type { IAutoMovieFilmSound, IAutoMovieMixFilmSound } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { spokenLineSpan } from "./spokenLineSpan";

test("places a spoken line over its speech span without its audio fields", () => {
  const line: IAutoMovieFilmSound.ILine = {
    id: "l1",
    text: "Hello.",
    language: "en",
    speaker: "ana",
    startFrame: 12,
    pcm: "audio/l1.wav",
    receipt: "audio/l1.json",
  };
  const placed: IAutoMovieMixFilmSound.ILine["line"] = spokenLineSpan(line, 40);
  assert.deepEqual(placed, {
    id: "l1",
    text: "Hello.",
    language: "en",
    speaker: "ana",
    startFrame: 12,
    endFrame: 40,
  });
});

test("leaves the speaker out when the line names none", () => {
  const line: IAutoMovieFilmSound.ILine = {
    id: "l2",
    text: "Who?",
    language: "en",
    startFrame: 0,
    pcm: "audio/l2.wav",
    receipt: "audio/l2.json",
  };
  const placed: IAutoMovieMixFilmSound.ILine["line"] = spokenLineSpan(line, 9);
  assert.equal("speaker" in placed, false);
  assert.equal(placed.endFrame, 9);
});
