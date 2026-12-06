import type { IAutoMoviePoseKeypointSidecar } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { serializePoseKeypointSidecar } from "./serializePoseKeypointSidecar";

describe("serializePoseKeypointSidecar", (): void => {
  test("writes two-space JSON in declaration order with one trailing newline", (): void => {
    const sidecar: IAutoMoviePoseKeypointSidecar = {
      target: "shot",
      fps: 24,
      frameCount: 0,
      frames: [],
    };
    assert.equal(
      serializePoseKeypointSidecar(sidecar),
      '{\n  "target": "shot",\n  "fps": 24,\n  "frameCount": 0,\n  "frames": []\n}\n',
    );
    assert.deepEqual(JSON.parse(serializePoseKeypointSidecar(sidecar)), sidecar);
  });
});
