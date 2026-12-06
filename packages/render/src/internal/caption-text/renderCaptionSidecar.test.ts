import type { IAutoMovieCaptionSidecar } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { renderCaptionSidecar } from "./renderCaptionSidecar";

describe("renderCaptionSidecar", (): void => {
  test("writes two-space indented JSON ending in exactly one newline", (): void => {
    const sidecar: IAutoMovieCaptionSidecar = {
      target: "t",
      fps: 24,
      frameCount: 1,
      entries: [],
    };
    assert.equal(
      renderCaptionSidecar(sidecar),
      '{\n  "target": "t",\n  "fps": 24,\n  "frameCount": 1,\n  "entries": []\n}\n',
    );
  });

  test("round-trips an entry through JSON.parse", (): void => {
    const sidecar: IAutoMovieCaptionSidecar = {
      target: "t",
      fps: 30,
      frameCount: 2,
      entries: [
        { frameStart: 0, frameEnd: 2, beat: "b", caption: "Line\n\"two\"", slug: null },
      ],
    };
    assert.deepEqual(JSON.parse(renderCaptionSidecar(sidecar)), sidecar);
  });
});
