import type { IAutoMovieDialogueMouthTrack, IAutoMovieDrawnMouth, IAutoMovieHumanVisemeWeights } from "@automovie/interface";
import { AutoMovieRenderDialogueMouthRecorder } from "@automovie/render";

import { assert, test } from "../../../../tooling/test-runner/src/support/unit";

test("records each actor's last read in first-read order and owns the captured weights", () => {
  type Line = IAutoMovieDialogueMouthTrack["lines"][number];

  function line(actor: string): Line {
    return { line: actor, actor, startFrame: 10, endFrame: 13, jaw: [0, 6, 12], ranges: null };
  }

  const recorder: AutoMovieRenderDialogueMouthRecorder =
    new AutoMovieRenderDialogueMouthRecorder({ fps: 24, lines: [line("ann"), line("bob")] });
  assert.deepEqual(recorder.drawn(), []);
  recorder.mouths.jaw("ann", 11 / 24);
  const read: IAutoMovieHumanVisemeWeights = recorder.mouths.visemes("bob", 11 / 24);
  recorder.mouths.jaw("ann", 12 / 24);
  read.aa = 1;

  const expected: IAutoMovieDrawnMouth[] = [
    { actor: "ann", jaw: 12 },
    { actor: "bob", visemes: { aa: 0.5, sil: 0.5 } },
  ];
  const drawn: IAutoMovieDrawnMouth[] = recorder.drawn();
  assert.deepEqual(drawn, expected);
  assert.ok(drawn[1]?.visemes);
  drawn[1].visemes.aa = 0;
  assert.deepEqual(recorder.drawn(), expected);

  recorder.clear();
  assert.deepEqual(recorder.drawn(), []);
});
