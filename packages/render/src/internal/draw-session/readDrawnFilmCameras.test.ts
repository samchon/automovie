import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieDrawnFilmCameras,
  IAutoMovieInspectionCamera,
  IAutoMoviePlaybackLayer,
  IAutoMoviePlaybackTimeline,
} from "@automovie/interface";

import { composeDrawLayers } from "./composeDrawLayers";
import { readDrawnFilmCameras } from "./readDrawnFilmCameras";

type IProjection = IAutoMovieInspectionCamera.IProjectionIdentity;

describe("readDrawnFilmCameras", (): void => {
  const cut: IAutoMoviePlaybackTimeline = {
    runtime: 7,
    entries: [
      { entry: 0, shot: "street", start: 0, played: 4, offset: 0 },
      { entry: 1, shot: "door", start: 3, played: 4, offset: 10, playbackRate: 0.5 },
    ],
  };
  const outgoing: IAutoMoviePlaybackLayer = {
    entry: 0,
    shot: "street",
    time: 3.25,
    weight: 0.75,
    live: false,
  };
  const live: IAutoMoviePlaybackLayer = {
    entry: 1,
    shot: "door",
    time: 10.125,
    weight: 0.25,
    live: true,
  };

  test("gives a picture without a cut its one camera on the output clock", (): void => {
    const source = { entry: null, shot: null, time: 1.5, projection: projection(1) };
    assert.deepEqual(
      readDrawnFilmCameras(film(null, null, null), undefined, 1.5, projection(1), []),
      { shown: source, layers: [{ ...source, weight: 1 }] },
    );
  });

  test("puts the live entry of a plain frame on its own retimed shot clock", (): void => {
    const cameras: IAutoMovieDrawnFilmCameras | undefined = readDrawnFilmCameras(
      film(null, null, cut.entries[1]!),
      cut,
      5,
      projection(1),
      [],
    );
    // Two output seconds in, at half rate, from the trim's tenth second.
    const source = { entry: 1, shot: "door", time: 11, projection: projection(1) };
    assert.deepEqual(cameras, { shown: source, layers: [{ ...source, weight: 1 }] });
  });

  test("keeps each dissolve layer with the camera that drew it, outgoing first", (): void => {
    const cameras: IAutoMovieDrawnFilmCameras | undefined = readDrawnFilmCameras(
      film([outgoing, live], outgoing, outgoing),
      cut,
      3.25,
      projection(1),
      [projection(2)],
    );
    const street = { entry: 0, shot: "street", time: 3.25, projection: projection(1) };
    const door = { entry: 1, shot: "door", time: 10.125, projection: projection(2) };
    assert.deepEqual(cameras, {
      shown: street,
      layers: [
        { ...street, weight: 0.75 },
        { ...door, weight: 0.25 },
      ],
    });
  });

  test("states the shown camera but no layer where a fade is black", (): void => {
    const black: IAutoMoviePlaybackLayer = { ...live, weight: 0 };
    assert.deepEqual(
      readDrawnFilmCameras(film([black], black, black), cut, 3.25, projection(1), []),
      {
        shown: { entry: 1, shot: "door", time: 10.125, projection: projection(1) },
        layers: [],
      },
    );
  });

  test("states nothing when a camera's matrices were singular", (): void => {
    assert.equal(
      readDrawnFilmCameras(film(null, null, null), undefined, 0, undefined, []),
      undefined,
    );
    assert.equal(
      readDrawnFilmCameras(
        film([outgoing, live], outgoing, outgoing),
        cut,
        3.25,
        projection(1),
        [undefined],
      ),
      undefined,
    );
  });
});

function film(
  layers: IAutoMoviePlaybackLayer[] | null,
  shown: IAutoMoviePlaybackLayer | null,
  placed: Parameters<typeof readDrawnFilmCameras>[0]["placed"],
): Parameters<typeof readDrawnFilmCameras>[0] {
  return { layers, composition: composeDrawLayers(layers, shown), placed };
}

/** A projection told apart by its layer mask. */
function projection(layers: number): IProjection {
  return { width: 2, height: 2, worldToView: [], viewToClip: [], layers };
}
