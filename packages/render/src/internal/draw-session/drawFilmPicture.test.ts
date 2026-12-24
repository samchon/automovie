import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieFilmColorLayer, IAutoMoviePlaybackLayer } from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderDrawFilm } from "../../draw/AutoMovieRenderDrawFilm";
import type { AutoMovieRenderTransitionDisplays } from "../../scene/animation/AutoMovieRenderTransitionDisplays";
import type { IDrawBeautyLayer } from "../film-compositing/IDrawBeautyLayer";
import type { IDrawBeautyPlateProps } from "../film-compositing/IDrawBeautyPlateProps";
import type { IDrawBeautyProps } from "../film-compositing/IDrawBeautyProps";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { BEAUTY_PASS } from "../render-passes/BEAUTY_PASS";
import { CLAY_PASS } from "../render-passes/CLAY_PASS";
import { DEPTH_PASS } from "../render-passes/DEPTH_PASS";
import { GRAPHICS_PASS } from "../render-passes/GRAPHICS_PASS";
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

  test("shows a gap's colour in an opaque picture that mixes shots and nothing in any other", (): void => {
    for (const [pass, colour] of [
      [BEAUTY_PASS, [0.25, 0.5, 1, 1]],
      [CLAY_PASS, [0.25, 0.5, 1, 1]],
      [GRAPHICS_PASS, [0, 0, 0, 0]],
      [DEPTH_PASS, [0, 0, 0, 0]],
    ] satisfies [IAutoMovieRenderPass, number[]][]) {
      const draw: IFilmWorld = world();
      const cleared: number[][] = [];
      const plain: IDrawFilm<AutoMovieRenderDrawFilm.IRenderer> = film(draw, null, null);
      drawFilmPicture(
        {
          ...plain,
          filler: { r: 0.25, g: 0.5, b: 1, a: 1, hex: null },
          props: {
            ...plain.props,
            pass,
            renderer: {
              ...plain.props.renderer,
              getClearColor: (target) => target.setRGB(0, 0, 0),
              getClearAlpha: () => 1,
              setClearColor: (color, alpha) => {
                assert(color instanceof THREE.Color);
                cleared.push([color.r, color.g, color.b, alpha!]);
              },
            },
          },
        },
        draw.lens,
        undefined,
      );
      assert.deepEqual(cleared[0], colour, pass.id);
    }
  });

  test("lets a gap's colour through a clip in the passes that show it bare", (): void => {
    const clip: IAutoMoviePlaybackLayer = { ...live, weight: 0.75 };
    const backdrop: IAutoMovieFilmColorLayer = {
      type: "color", color: { r: 0.25, g: 0.5, b: 1, a: 1, hex: null }, weight: 0.25,
    };
    function shows(pass: IAutoMovieRenderPass, layer: IAutoMoviePlaybackLayer): string {
      const draw: IFilmWorld = world();
      const plain: IDrawFilm<AutoMovieRenderDrawFilm.IRenderer> = film(draw, [layer], layer);
      drawFilmPicture({
        ...plain,
        composition: composeDrawLayers([layer], layer, { ...backdrop, weight: 1 - layer.weight }),
        props: { ...plain.props, pass },
      }, draw.lens, undefined);
      return draw.display;
    }
    assert.equal(shows(BEAUTY_PASS, clip), "beauty 1.5 x0.75 + colour 0.25 0.5 1 x0.25");
    assert.equal(shows(BEAUTY_PASS, { ...clip, weight: 0 }), "colour 0.25 0.5 1 x1");
    // A plate keeps its alpha, so the gap stays empty.
    assert.equal(shows(GRAPHICS_PASS, clip), "plate 1.5 x0.75");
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
          layers: readonly (AutoMovieRenderTransitionDisplays.IHeldLayer | IAutoMovieFilmColorLayer)[],
          transparent: boolean,
        ): void => {
          state.display =
            layers
              .map(
                (layer): string =>
                  `${"slot" in layer ? state.slots[layer.slot] : `colour ${layer.color.r} ${layer.color.g} ${layer.color.b}`} x${layer.weight}`,
              )
              .join(" + ") + (transparent ? " (transparent)" : "");
        },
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
