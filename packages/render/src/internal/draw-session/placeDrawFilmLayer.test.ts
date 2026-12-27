import { createStatedProduction } from "../test/engine/createStatedProduction";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import type { AutoMovieRenderDrawFilm } from "../../draw/AutoMovieRenderDrawFilm";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { BEAUTY_PASS } from "../render-passes/BEAUTY_PASS";
import { placeDrawFilmLayer } from "./placeDrawFilmLayer";

describe("placeDrawFilmLayer", (): void => {
  test("places the subject at the second, then prepares its draw with the renderer", async (): Promise<void> => {
    const draw: IPlaceWorld = world();
    await placeDrawFilmLayer(draw.props, null)(0.75);
    assert.equal(draw.clock, 0.75);
    assert.deepEqual(draw.prepared, [
      { renderer: draw.props.renderer, seconds: 0.75, clock: 0.75 },
    ]);
  });

  test("places a subject without beforeDraw and prepares nothing", async (): Promise<void> => {
    const draw: IPlaceWorld = world();
    const { beforeDraw: _, ...bare } = draw.props.scene;
    await placeDrawFilmLayer({ ...draw.props, scene: bare }, null)(1.25);
    assert.equal(draw.clock, 1.25);
    assert.deepEqual(draw.prepared, []);
  });

  test("draws the second of the film for a layer whose entry the subject's cut lacks, and names it", async (): Promise<void> => {
    const draw: IPlaceWorld = world();
    await placeDrawFilmLayer(
      {
        ...draw.props,
        scene: {
          ...draw.props.scene,
          production: createStatedProduction({ duration: 1, shots: ["door"], seconds: {} }),
        },
      },
      { entry: 3, shot: "door" },
    )(0.5);
    assert.equal(draw.clock, 0.5);
    assert.equal(draw.prepared.length, 1);
    assert.match(readDrawFaults(draw.props.scene.scene)[0]!.message, /no entry 3 that plays the shot "door"/);
  });
});

interface IPlaceWorld {
  clock: number | null;
  prepared: {
    renderer: AutoMovieRenderDrawFilm.IRenderer;
    seconds: number;
    clock: number | null;
  }[];
  readonly props: AutoMovieRenderDrawFilm.IProps<AutoMovieRenderDrawFilm.IRenderer>;
}

function world(): IPlaceWorld {
  const lens: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
  const state: IPlaceWorld = {
    clock: null,
    prepared: [],
    props: {
      name: "hero",
      scene: {
        scene: new THREE.Scene(),
        camera: lens,
        durationSeconds: 2,
        fps: 24,
        width: 320,
        height: 180,
        seek: async (seconds: number): Promise<void> => {
          state.clock = seconds;
        },
        beforeDraw: (
          renderer: AutoMovieRenderDrawFilm.IRenderer,
          seconds: number,
        ): void => {
          state.prepared.push({ renderer, seconds, clock: state.clock });
        },
        dispose: (): void => {},
      },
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
      seconds: 1.5,
      width: 320,
      height: 180,
      transparent: false,
      film: true,
      camera: (): THREE.Camera => lens,
      configureRaster: (): void => {},
      restore: (): void => {},
    },
  };
  return state;
}
