import { AutoMovieEngineEditorial } from "@automovie/engine";
import type {
  IAutoMovieContactReceipt,
  IAutoMovieSequence,
  IAutoMovieShot,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareFilmCollisionMotion } from "./prepareFilmCollisionMotion";

describe("prepareFilmCollisionMotion", (): void => {
  const contact = (): IAutoMovieContactReceipt | null => null;
  const place = (): void => {};
  const layers = (): never[] => [];
  const VIEWER_LIMITS = {
    placements: 4,
    depth: 6,
    comparisons: 300,
    posedVertices: 1_000,
    surfaceTriangles: 2_000,
    parts: 400,
  };

  function shot(id: string): IAutoMovieShot {
    return {
      id,
      name: null,
      scene: "scene-yard",
      camera: "cam-main",
      cameraMotion: null,
      performances: [],
      objectMotions: [],
      duration: 2,
    };
  }

  // Two two-second shots hard-cut at film second two.
  const SEQUENCE: IAutoMovieSequence = {
    id: "yard",
    name: null,
    fps: 10,
    shots: [
      { shot: "walk", trim: null, transition: null },
      { shot: "close", trim: null, transition: null },
    ],
  };
  const PLAYBACK = {
    sequence: SEQUENCE,
    timeline: AutoMovieEngineEditorial.sequenceTimeline(SEQUENCE, [
      shot("walk"),
      shot("close"),
    ]),
  };

  test("observes nothing without placement or a positive frame rate", (): void => {
    const time = { filmTime: 1 };
    assert.equal(
      prepareFilmCollisionMotion(
        { production: {}, geometry: { contact }, fps: 10, sample: { time, mode: "viewer" } },
        layers,
      ),
      undefined,
    );
    for (const fps of [undefined, 0, -10])
      assert.equal(
        prepareFilmCollisionMotion(
          { production: {}, geometry: { contact }, fps, sample: { time, mode: "viewer", place } },
          layers,
        ),
        undefined,
      );
  });

  test("starts at the preceding output instant, rounding the index up", (): void => {
    // 0.1 + 0.2 s at 10 Hz is binary 3.0000000000000004: still output frame
    // 3, from 0.2 s.
    const time = { filmTime: 0.1 + 0.2 };
    assert.deepEqual(
      prepareFilmCollisionMotion(
        { production: {}, geometry: { contact }, fps: 10, sample: { time, mode: "viewer", place } },
        layers,
      ),
      {
        time,
        fromSeconds: 0.2,
        continuous: true,
        place,
        layers,
        geometry: { contact },
        limits: VIEWER_LIMITS,
      },
    );
  });

  test("takes the scheduled output frame and clamps the start at zero", (): void => {
    const time = { filmTime: 0, outputFrame: 0 };
    const motion = prepareFilmCollisionMotion(
      { production: { playback: PLAYBACK }, geometry: { contact }, fps: 10, sample: { time, mode: "viewer", place } },
      layers,
    );
    assert.equal(motion?.fromSeconds, 0);
    assert.equal(motion?.continuous, true);
    const scheduled = prepareFilmCollisionMotion(
      { production: {}, geometry: { contact }, fps: 10, sample: { time: { filmTime: 1, outputFrame: 5 }, mode: "viewer", place } },
      layers,
    );
    assert.equal(scheduled?.fromSeconds, 0.4);
  });

  test("ends continuity across a cut but not inside a shot", (): void => {
    const across = prepareFilmCollisionMotion(
      { production: { playback: PLAYBACK }, geometry: { contact }, fps: 10, sample: { time: { filmTime: 2 }, mode: "viewer", place } },
      layers,
    );
    assert.equal(across?.fromSeconds, 1.9);
    assert.equal(across?.continuous, false);
    const inside = prepareFilmCollisionMotion(
      { production: { playback: PLAYBACK }, geometry: { contact }, fps: 10, sample: { time: { filmTime: 1 }, mode: "viewer", place } },
      layers,
    );
    assert.equal(inside?.continuous, true);
  });
});
