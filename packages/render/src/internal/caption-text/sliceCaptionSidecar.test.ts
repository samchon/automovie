import type { IAutoMovieCaptionSidecar } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sliceCaptionSidecar } from "./sliceCaptionSidecar";

const sidecar: IAutoMovieCaptionSidecar = {
  target: "seq",
  fps: 24,
  frameCount: 10,
  entries: [
    { frameStart: 0, frameEnd: 3, beat: "a", caption: "A", slug: null },
    { frameStart: 3, frameEnd: 7, beat: "b", caption: null, slug: "INT. X - DAY" },
    { frameStart: 7, frameEnd: 10, beat: "c", caption: "C", slug: null },
  ],
};

describe("sliceCaptionSidecar", (): void => {
  test("clips spans to the window and rebases them to frame zero", (): void => {
    assert.deepEqual(sliceCaptionSidecar(sidecar, 2, 8), {
      target: "seq",
      fps: 24,
      frameCount: 6,
      entries: [
        { frameStart: 0, frameEnd: 1, beat: "a", caption: "A", slug: null },
        { frameStart: 1, frameEnd: 5, beat: "b", caption: null, slug: "INT. X - DAY" },
        { frameStart: 5, frameEnd: 6, beat: "c", caption: "C", slug: null },
      ],
    });
  });

  test("starts at the first span ending after the start and stops before the end", (): void => {
    // Frame 3 is the first frame of "b": "a" ends exactly there and is excluded.
    // The window ends at 7, the first frame of "c", which is excluded too.
    assert.deepEqual(
      sliceCaptionSidecar(sidecar, 3, 7).entries.map((entry) => [
        entry.beat,
        entry.frameStart,
        entry.frameEnd,
      ]),
      [["b", 0, 4]],
    );
  });

  test("clamps an end past coverage to the frame count", (): void => {
    const sliced: IAutoMovieCaptionSidecar = sliceCaptionSidecar(sidecar, 8, 100);
    assert.equal(sliced.frameCount, 2);
    assert.deepEqual(sliced.entries, [
      { frameStart: 0, frameEnd: 2, beat: "c", caption: "C", slug: null },
    ]);
  });

  test("returns every span unchanged for the whole range", (): void => {
    assert.deepEqual(sliceCaptionSidecar(sidecar, 0, 10), sidecar);
  });

  test("refuses negative starts, empty windows and starts beyond coverage", (): void => {
    assert.throws(() => sliceCaptionSidecar(sidecar, -1, 2), /frameStart must be a non-negative/);
    assert.throws(() => sliceCaptionSidecar(sidecar, 4, 4), /frameEnd must be an integer > frameStart/);
    assert.throws(() => sliceCaptionSidecar(sidecar, 10, 11), /at or beyond the sidecar's 10 frames/);
  });
});
