import { createStatedProduction } from "../test/engine/createStatedProduction";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMoviePlaybackLayer,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderDrawFilm } from "../../draw/AutoMovieRenderDrawFilm";
import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import { BEAUTY_PASS } from "../render-passes/BEAUTY_PASS";
import { createDrawFilm } from "./createDrawFilm";
import type { IDrawFilm } from "./IDrawFilm";

describe("createDrawFilm", (): void => {
  test("composes nothing for a subject without a cut", (): void => {
    const film: IDrawFilm<AutoMovieRenderDrawFilm.IRenderer> = createDrawFilm(
      props(subject(false), 0.625, true),
    );
    assert.equal(film.layers, null);
    assert.equal(film.composition, null);
    assert.equal(film.placed, null);
    assert.equal(film.byShot, false);
  });

  test("plans a dissolve's layers and places the heavier outgoing shot by shot", (): void => {
    const film: IDrawFilm<AutoMovieRenderDrawFilm.IRenderer> = createDrawFilm(
      props(subject(true), 0.625, true),
    );
    assert.deepEqual(
      film.layers?.map(
        (layer: IAutoMoviePlaybackLayer): [string, number, boolean] => [
          layer.shot,
          layer.weight,
          layer.live,
        ],
      ),
      [
        ["shot:a", 0.75, false],
        ["shot:b", 0.25, true],
      ],
    );
    assert.equal(film.composition?.shown?.layer.shot, "shot:a");
    assert.deepEqual(
      film.composition?.beforeShown.map(
        (drawing: { layer: IAutoMoviePlaybackLayer }): string => drawing.layer.shot,
      ),
      ["shot:b"],
    );
    assert.equal(film.placed?.shot, "shot:a");
    assert.equal(film.byShot, true);
  });

  test("keeps the shown placement but composes no layer when the film is not composited", (): void => {
    const film: IDrawFilm<AutoMovieRenderDrawFilm.IRenderer> = createDrawFilm(
      props(subject(true), 0.625, false),
    );
    assert.equal(film.layers, null);
    assert.equal(film.composition, null);
    assert.equal(film.placed?.shot, "shot:a");
    assert.equal(film.byShot, true);
  });
});

function subject(
  cut: boolean,
): IAutoMovieRenderDrawScene<AutoMovieRenderDrawFilm.IRenderer> {
  return {
    scene: new THREE.Scene(),
    camera: new THREE.PerspectiveCamera(),
    durationSeconds: 1.5,
    fps: 24,
    width: 320,
    height: 180,
    seek: async (): Promise<void> => {},
    seekShot: async (): Promise<void> => {},
    dispose: (): void => {},
    ...(cut
      ? {
          production: createStatedProduction({
            duration: 1.5,
            shots: ["shot:a", "shot:b"],
            seconds: { 0.625: { live: 1, shown: 0, layers: [[0, 0.625, 0.75], [1, 0.125, 0.25]] } },
          }),
        }
      : {}),
  };
}

function props(
  scene: IAutoMovieRenderDrawScene<AutoMovieRenderDrawFilm.IRenderer>,
  seconds: number,
  film: boolean,
): AutoMovieRenderDrawFilm.IProps<AutoMovieRenderDrawFilm.IRenderer> {
  return {
    name: "hero",
    scene,
    renderer: {
      toneMapping: THREE.NoToneMapping,
      toneMappingExposure: 1,
      autoClear: true,
      shadowMap: { autoUpdate: true },
      getRenderTarget: (): null => null,
      setRenderTarget: (): void => {},
      render: (): void => {},
      clear: (): void => {},
    },
    beauty: {
      sample: async (): Promise<undefined> => undefined,
      draw: (): void => {},
      plate: (): void => {},
      hold: (): void => {},
      composite: (): void => {},
    },
    pass: BEAUTY_PASS,
    values: {},
    surface: (): void => {},
    seconds,
    width: 320,
    height: 180,
    transparent: false,
    film,
    camera: (): THREE.Camera => scene.camera,
    configureRaster: (): void => {},
    restore: (): void => {},
  };
}
