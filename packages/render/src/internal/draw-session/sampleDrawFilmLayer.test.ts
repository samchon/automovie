import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieRenderDrawFilm } from "../../draw/AutoMovieRenderDrawFilm";
import type { IDrawBeautyLayer } from "../film-compositing/IDrawBeautyLayer";
import { sampleDrawFilmLayer } from "./sampleDrawFilmLayer";

describe("sampleDrawFilmLayer", (): void => {
  test("samples the film's second, size, camera and alpha through a seek that places and prepares", async (): Promise<void> => {
    const draw: ISampleWorld = world();
    assert.equal(
      await sampleDrawFilmLayer({ ...draw.props, alpha: "coverage" }, null),
      undefined,
    );
    assert.deepEqual(draw.asked, [
      { seconds: 1.5, width: 320, height: 180, alpha: "coverage", camera: draw.lens },
    ]);
    assert.deepEqual(draw.clock, [1.25, 1.5]);
    assert.deepEqual(draw.prepared, [1.25, 1.5]);
  });

  test("leaves alpha out of the request when the film has none", async (): Promise<void> => {
    const draw: ISampleWorld = world();
    await sampleDrawFilmLayer(draw.props, null);
    assert.equal(draw.asked[0]?.alpha, undefined);
    assert.equal(draw.asked.length, 1);
  });
});

interface ISampleWorld {
  clock: number[];
  prepared: number[];
  asked: {
    seconds: number;
    width: number;
    height: number;
    alpha: IDrawBeautyLayer["alpha"];
    camera: THREE.Camera;
  }[];
  readonly lens: THREE.PerspectiveCamera;
  readonly props: AutoMovieRenderDrawFilm.IProps<AutoMovieRenderDrawFilm.IRenderer>;
}

function world(): ISampleWorld {
  const lens: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
  const state: ISampleWorld = {
    clock: [],
    prepared: [],
    asked: [],
    lens,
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
          state.clock.push(seconds);
        },
        beforeDraw: (_: AutoMovieRenderDrawFilm.IRenderer, seconds: number): void => {
          state.prepared.push(seconds);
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
        // A shutter sample places an earlier second before the film's own.
        sample: async (props: IDrawBeautyLayer): Promise<undefined> => {
          state.asked.push({
            seconds: props.seconds,
            width: props.width,
            height: props.height,
            alpha: props.alpha,
            camera: props.camera(props.seconds),
          });
          await props.seek(props.seconds - 0.25);
          await props.seek(props.seconds);
          return undefined;
        },
        draw: (): void => {},
        plate: (): void => {},
        hold: (): void => {},
        composite: (): void => {},
      },
      shade: "beauty",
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
