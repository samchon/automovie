import { AutoMovieEnginePlayback } from "@automovie/engine";
import type {
  IAutoMoviePlaybackLayer,
  IAutoMovieSequence,
  IAutoMovieShot,
} from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieRenderDrawFilm } from "../../draw/AutoMovieRenderDrawFilm";
import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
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

function shot(id: string): IAutoMovieShot {
  return {
    id,
    name: null,
    scene: "scene-duel",
    camera: "cam-main",
    cameraMotion: null,
    performances: [],
    objectMotions: [],
    duration: 2,
  };
}

function subject(
  cut: boolean,
): IAutoMovieRenderDrawScene<AutoMovieRenderDrawFilm.IRenderer> {
  const sequence: IAutoMovieSequence = {
    id: "seq:duel",
    name: "duel",
    fps: 24,
    shots: [
      { shot: "shot:a", trim: { start: 0, duration: 1 }, transition: null },
      {
        shot: "shot:b",
        trim: { start: 0, duration: 1 },
        transition: { kind: "crossDissolve", duration: 0.5 },
      },
    ],
  };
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
          sequence,
          cut: AutoMovieEnginePlayback.preparePlaybackTimeline(sequence, [
            shot("shot:a"),
            shot("shot:b"),
          ]).timeline,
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
    shade: "beauty",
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
