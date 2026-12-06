import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieRenderDrawFilm } from "../../draw/AutoMovieRenderDrawFilm";
import type { AutoMovieRenderTransitionDisplays } from "../../scene/AutoMovieRenderTransitionDisplays";
import type { IDrawBeautyLayer } from "../film-compositing/IDrawBeautyLayer";
import type { IDrawBeautyPlateProps } from "../film-compositing/IDrawBeautyPlateProps";
import type { IDrawBeautyProps } from "../film-compositing/IDrawBeautyProps";
import { renderDrawFilmLayer } from "./renderDrawFilmLayer";

describe("renderDrawFilmLayer", (): void => {
  test("draws the beauty picture with the sampled optics and the film's alpha", (): void => {
    const draw: IFilmWorld = world("beauty");
    renderDrawFilmLayer(draw.props, draw.lens, undefined);
    assert.equal(draw.display, "beauty 1.5 at 320x180");
    renderDrawFilmLayer({ ...draw.props, alpha: "coverage" }, draw.lens, undefined);
    assert.equal(draw.display, "beauty 1.5 at 320x180 coverage");
  });

  test("draws the graphics plate for the graphics shade", (): void => {
    const draw: IFilmWorld = world("graphics");
    renderDrawFilmLayer(draw.props, draw.lens, undefined);
    assert.equal(draw.display, "plate 1.5 at 320x180");
  });

  test("draws through the camera it is given, not the film's own", (): void => {
    const draw: IFilmWorld = world("beauty");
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

function world(shade: "beauty" | "graphics"): IFilmWorld {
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
      shade,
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
