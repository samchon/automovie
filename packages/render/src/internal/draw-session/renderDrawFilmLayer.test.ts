import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import type { AutoMovieRenderDrawFilm } from "../../draw/AutoMovieRenderDrawFilm";
import type { AutoMovieRenderTransitionDisplays } from "../../scene/animation/AutoMovieRenderTransitionDisplays";
import type { IDrawBeautyLayer } from "../film-compositing/IDrawBeautyLayer";
import type { IDrawBeautyPlateProps } from "../film-compositing/IDrawBeautyPlateProps";
import type { IDrawBeautyProps } from "../film-compositing/IDrawBeautyProps";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { BEAUTY_PASS } from "../render-passes/BEAUTY_PASS";
import { CLAY_PASS } from "../render-passes/CLAY_PASS";
import { GRAPHICS_PASS } from "../render-passes/GRAPHICS_PASS";
import { renderDrawFilmLayer } from "./renderDrawFilmLayer";

describe("renderDrawFilmLayer", (): void => {
  test("draws the beauty picture with the sampled optics and the film's alpha", (): void => {
    const draw: IFilmWorld = world(BEAUTY_PASS);
    renderDrawFilmLayer(draw.props, draw.lens, undefined);
    assert.equal(draw.display, "beauty 1.5 at 320x180");
    renderDrawFilmLayer({ ...draw.props, alpha: "coverage" }, draw.lens, undefined);
    assert.equal(draw.display, "beauty 1.5 at 320x180 coverage");
  });

  test("draws one plain sample for a pass that averages none", (): void => {
    const draw: IFilmWorld = world(GRAPHICS_PASS);
    renderDrawFilmLayer(draw.props, draw.lens, undefined);
    assert.equal(draw.display, "plate 1.5 at 320x180");
  });

  test("leaves a pass without the film's response to the host", (): void => {
    const draw: IFilmWorld = world(CLAY_PASS);
    renderDrawFilmLayer(draw.props, draw.lens, undefined);
    assert.equal(draw.display, "surface");
  });

  test("draws through the camera it is given, not the film's own", (): void => {
    const draw: IFilmWorld = world(BEAUTY_PASS);
    const other: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
    let seen: THREE.Camera | null = null;
    renderDrawFilmLayer(
      {
        ...draw.props,
        beauty: {
          ...draw.props.beauty,
          draw: (props: IDrawBeautyProps): void => {
            seen = props.camera;
          },
        },
      },
      other,
      undefined,
    );
    assert.equal(seen, other);
  });
});

interface IFilmWorld {
  display: string;
  readonly lens: THREE.PerspectiveCamera;
  readonly props: AutoMovieRenderDrawFilm.IProps<IFilmWorldRenderer>;
}

type IFilmWorldRenderer = AutoMovieRenderDrawFilm.IRenderer;

function world(pass: IAutoMovieRenderPass): IFilmWorld {
  const lens: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
  let target: THREE.WebGLRenderTarget | null = null;
  const state: IFilmWorld = {
    display: "",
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
        seek: async (): Promise<void> => {},
        dispose: (): void => {},
      },
      renderer: {
        toneMapping: THREE.NoToneMapping,
        toneMappingExposure: 1,
        autoClear: true,
        shadowMap: { autoUpdate: true },
        getRenderTarget: (): THREE.WebGLRenderTarget | null => target,
        setRenderTarget: (next: THREE.WebGLRenderTarget | null): void => {
          target = next;
        },
        render: (): void => {},
        clear: (): void => {
          state.display = "";
        },
      },
      beauty: {
        sample: async (props: IDrawBeautyLayer): Promise<undefined> => {
          await props.seek(props.seconds);
          return undefined;
        },
        draw: (props: IDrawBeautyProps): void => {
          state.display = `beauty ${props.seconds} at ${props.width}x${props.height}${props.alpha === undefined ? "" : ` ${props.alpha}`}`;
        },
        plate: (props: IDrawBeautyPlateProps): void => {
          state.display = `plate ${props.seconds} at ${props.width}x${props.height}`;
        },
        hold: (): void => {},
        composite: (
          _layers: readonly AutoMovieRenderTransitionDisplays.IHeldLayer[],
        ): void => {},
      },
      pass,
      values: {},
      surface: (): void => {
        state.display = "surface";
      },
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
