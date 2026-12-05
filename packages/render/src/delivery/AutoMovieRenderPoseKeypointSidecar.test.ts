import type { IAutoMovieSequence, IAutoMovieShot } from "@automovie/interface";

import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieRenderPoseKeypointSidecar } from "../index";

test("labels output frames with their beats and actor keypoints", (): void => {
  function shot(id: string, duration: number): IAutoMovieShot {
    return {
      id,
      name: null,
      scene: "scene",
      camera: "cam",
      cameraMotion: null,
      performances: [],
      objectMotions: [],
      duration,
    };
  }

  const sequence: IAutoMovieSequence = {
    id: "seq",
    name: "seq",
    fps: 24,
    shots: [
      { shot: "shot:a", trim: { start: 0, duration: 1 }, transition: null },
      { shot: "shot:b", trim: { start: 0, duration: 1 }, transition: null },
    ],
  };
  const props = {
    sequence,
    shots: [shot("shot:a", 1), shot("shot:b", 1)],
    scenes: [],
    motions: [],
    skeletons: [],
  };
  const sidecar = AutoMovieRenderPoseKeypointSidecar.plan({ ...props, fps: 4 });
  assert.deepEqual(
    [sidecar.target, sidecar.fps, sidecar.frameCount],
    ["seq", 4, 8],
    "target",
  );
  assert.deepEqual(
    sidecar.frames.map((frame): string => frame.beat),
    ["a", "a", "a", "a", "b", "b", "b", "b"],
    "beats",
  );
  assert.deepEqual(
    sidecar.frames.every((frame): boolean => frame.actors.length === 0),
    true,
    "no actors",
  );
  assert.throws(
    (): void => {
    AutoMovieRenderPoseKeypointSidecar.plan({ ...props, fps: 0 });
  },
    (): boolean => true,
    "no rate",
  );
});
