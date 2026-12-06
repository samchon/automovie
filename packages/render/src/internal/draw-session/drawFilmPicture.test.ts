import type { IAutoMoviePlaybackLayer } from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieRenderDrawFilm } from "../../draw/AutoMovieRenderDrawFilm";
import type { AutoMovieRenderTransitionDisplays } from "../../scene/AutoMovieRenderTransitionDisplays";
import type { IDrawBeautyLayer } from "../film-compositing/IDrawBeautyLayer";
import type { IDrawBeautyPlateProps } from "../film-compositing/IDrawBeautyPlateProps";
import type { IDrawBeautyProps } from "../film-compositing/IDrawBeautyProps";
import { composeDrawLayers } from "./composeDrawLayers";
import { drawFilmPicture } from "./drawFilmPicture";
import type { IDrawFilm } from "./IDrawFilm";

describe("drawFilmPicture", (): void => {
  const outgoing: IAutoMoviePlaybackLayer = {
    entry: 0,
    shot: "street",
    time: 3.5,
    weight: 0.25,
    live: false,
  };
  const live: IAutoMoviePlaybackLayer = {
    entry: 1,
    shot: "door",
    time: 0.5,
    weight: 0.75,
    live: true,
  };

  test("draws the picture straight to the display outside a transition", (): void => {
    const draw: IFilmWorld = world();
    drawFilmPicture(film(draw, null, null), draw.lens, undefined);
    assert.equal(draw.display, "beauty 1.5");
    assert.deepEqual(draw.slots, []);
  });

  test("holds the shown layer in its slot and composites every drawn layer", (): void => {
    const draw: IFilmWorld = world();
    draw.slots[0] = "street held";
    drawFilmPicture(film(draw, [outgoing, live], live), draw.lens, undefined);
    assert.deepEqual(draw.slots, ["street held", "beauty 1.5"]);
    assert.equal(draw.display, "street held x0.25 + beauty 1.5 x0.75");
  });

  test("composites the held layers alone when the shown layer has no weight", (): void => {
    const draw: IFilmWorld = world();
    draw.slots[0] = "street held";
    const faded: IAutoMoviePlaybackLayer = { ...live, weight: 0 };
    drawFilmPicture(film(draw, [outgoing, faded], faded), draw.lens, undefined);
    assert.deepEqual(draw.slots, ["street held"]);
    assert.equal(draw.display, "street held x0.25");
  });

  test("passes the film's transparency to the composite", (): void => {
    const draw: IFilmWorld = world();
    draw.slots[0] = "street held";
    const transparent: IDrawFilm<AutoMovieRenderDrawFilm.IRenderer> = film(
      draw,
      [outgoing, live],
      live,
    );
    drawFilmPicture(
      { ...transparent, props: { ...transparent.props, transparent: true } },
      draw.lens,
      undefined,
    );
    assert.equal(
      draw.display,
      "street held x0.25 + beauty 1.5 x0.75 (transparent)",
    );
  });

  test("clears the display when no layer has weight", (): void => {
    const draw: IFilmWorld = world();
    draw.display = "stale";
    const faded: IAutoMoviePlaybackLayer = { ...live, weight: 0 };
    drawFilmPicture(film(draw, [faded], null), draw.lens, undefined);
    assert.equal(draw.display, "");
    assert.equal(draw.target, null);
  });
});

function film(
  draw: IFilmWorld,
  layers: IAutoMoviePlaybackLayer[] | null,
  shown: IAutoMoviePlaybackLayer | null,
): IDrawFilm<AutoMovieRenderDrawFilm.IRenderer> {
  return {
    props: draw.props,
    layers,
    composition: composeDrawLayers(layers, shown),
    placed: shown,
    byShot: shown !== null && !shown.live,
  };
}

interface IFilmWorld {
  display: string;
  slots: string[];
  target: THREE.WebGLRenderTarget | null;
  readonly lens: THREE.PerspectiveCamera;
  readonly props: AutoMovieRenderDrawFilm.IProps<AutoMovieRenderDrawFilm.IRenderer>;
}

function world(): IFilmWorld {
  const lens: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
  const state: IFilmWorld = {
    display: "",
    slots: [],
    target: new THREE.WebGLRenderTarget(1, 1),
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
        getRenderTarget: (): THREE.WebGLRenderTarget | null => state.target,
        setRenderTarget: (next: THREE.WebGLRenderTarget | null): void => {
          state.target = next;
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
          state.display = `beauty ${props.seconds}`;
        },
        plate: (props: IDrawBeautyPlateProps): void => {
          state.display = `plate ${props.seconds}`;
        },
        hold: (slot: number): void => {
          state.slots[slot] = state.display;
        },
        composite: (
          layers: readonly AutoMovieRenderTransitionDisplays.IHeldLayer[],
          transparent: boolean,
        ): void => {
          state.display =
            layers
              .map(
                (layer: AutoMovieRenderTransitionDisplays.IHeldLayer): string =>
                  `${state.slots[layer.slot]} x${layer.weight}`,
              )
              .join(" + ") + (transparent ? " (transparent)" : "");
        },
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
