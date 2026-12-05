import { AutoMovieRenderPoseKeypointSidecar } from "@automovie/render";

import { assert, describe, test } from "../../../../test/src/support/unit";

describe("AutoMovieRenderPoseKeypointSidecar", (): void => {
  test("plans a sidecar through the package entry", (): void => {
    const sidecar = AutoMovieRenderPoseKeypointSidecar.plan({
      sequence: { id: "seq", name: "seq", fps: 24, shots: [{ shot: "shot:a", trim: { start: 0, duration: 1 }, transition: null }] },
      shots: [{ id: "shot:a", name: null, scene: "scene", camera: "cam", cameraMotion: null, performances: [], objectMotions: [], duration: 1 }],
      scenes: [],
      motions: [],
      skeletons: [],
      fps: 2,
    });
    assert.deepEqual([sidecar.target, sidecar.frames.map((frame) => frame.beat)], ["seq", ["a", "a"]]);
  });
});
