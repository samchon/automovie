import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePlanPoseKeypointSidecarProps, IAutoMovieSceneDisplay, IAutoMovieSequenceDisplay, IAutoMovieShotDisplay } from "@automovie/interface";

import { planPoseKeypointSidecar } from "./planPoseKeypointSidecar";

describe("planPoseKeypointSidecar", (): void => {
  function shot(id: string): IAutoMovieShotDisplay {
    return { id, name: null, scene: "scene", camera: "cam", cameraMotion: null, performances: [], objectMotions: [], interactions: [], duration: 1 };
  }

  /** One-second cuts of the given shots, with a count of the shot preparations' scene lookups. */
  function props(cuts: string[], fps: number): [IAutoMoviePlanPoseKeypointSidecarProps, { lookups: number }] {
    const sequence: IAutoMovieSequenceDisplay = {
      id: "seq",
      name: "seq",
      fps: 24,
      shots: cuts.map((id: string) => ({ shot: id, trim: { start: 0, duration: 1 }, transition: null })),
    };
    const work = { lookups: 0 };
    const scenes: IAutoMovieSceneDisplay[] = new Proxy([], {
      get: (target: IAutoMovieSceneDisplay[], key: string | symbol, receiver: unknown): unknown => {
        if (key === "filter") work.lookups += 1;
        return Reflect.get(target, key, receiver);
      },
    });
    return [{ sequence, shots: [shot("shot:a"), shot("shot:b")], scenes, motions: [], skeletons: [], fps }, work];
  }

  test("labels each output frame with the beat of the shot it shows", (): void => {
    const [input] = props(["shot:a", "shot:b"], 4);
    const sidecar = planPoseKeypointSidecar(input);
    assert.deepEqual([sidecar.target, sidecar.fps, sidecar.frameCount], ["seq", 4, 8]);
    assert.deepEqual(
      sidecar.frames.map((frame) => [frame.frame, frame.beat, frame.actors]),
      [0, 1, 2, 3, 4, 5, 6, 7].map((index: number) => [index, index < 4 ? "a" : "b", []]),
    );
  });

  test("prepares each distinct shot once however often the cut repeats it", (): void => {
    const [input, work] = props(["shot:a", "shot:b", "shot:a"], 4);
    assert.equal(planPoseKeypointSidecar(input).frameCount, 12);
    assert.equal(work.lookups, 2);
  });

  test("refuses a rate that yields no frames", (): void => {
    assert.throws((): unknown => planPoseKeypointSidecar(props(["shot:a"], 0)[0]), { message: "fps must be > 0, but was 0" });
  });
});
