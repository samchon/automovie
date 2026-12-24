import { AutoMovieCompiler } from "@automovie/compiler";
import { createDrawFilm } from "./createDrawFilm";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieFilmOptics,
  IAutoMoviePlaybackLayer,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderDrawFilm } from "../../draw/AutoMovieRenderDrawFilm";
import type { AutoMovieRenderTransitionDisplays } from "../../scene/animation/AutoMovieRenderTransitionDisplays";
import type { IDrawBeautyLayer } from "../film-compositing/IDrawBeautyLayer";
import type { IDrawBeautyProps } from "../film-compositing/IDrawBeautyProps";
import { BEAUTY_PASS } from "../render-passes/BEAUTY_PASS";
import { DEPTH_PASS } from "../render-passes/DEPTH_PASS";
import { composeDrawLayers } from "./composeDrawLayers";
import type { IDrawFilm } from "./IDrawFilm";
import { prepareDrawFilm } from "./prepareDrawFilm";

describe("prepareDrawFilm", (): void => {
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

  test("holds every layer before the shown one, samples the shown one, and draws it when called", async (): Promise<void> => {
    const draw: IPrepareWorld = world(true);
    const picture: (camera: THREE.Camera) => void = await prepareDrawFilm(
      film(draw, [outgoing, live], live),
    );
    assert.deepEqual(draw.journal, [
      "restore",
      "configure",
      "sample 1.5",
      "configure",
      "beauty 1.5 sampled",
      "hold 0",
      "restore",
      "configure",
      "sample 1.5",
    ]);
    draw.journal.length = 0;
    picture(draw.lens);
    assert.deepEqual(draw.journal, ["beauty 1.5 sampled", "hold 1"]);
    // The held layer has optics too, so it is drawn from its own samples.
    assert.equal(draw.display, "beauty 1.5 sampled x0.25 + beauty 1.5 sampled x0.75");
  });

  test("a retained gap clears to the authored colour without sampling a shot", async (): Promise<void> => {
    const draw: IPrepareWorld = world(true);
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    try {
      const location = { file: "gap.ts", line: 1, column: 1 };
      const result = compiler.film.prepare({
        type: "sequence", id: "sequence", name: null, location,
        rate: { numerator: 24, denominator: 1 },
        entries: [{ type: "gap", id: "gap", location, frames: 48,
          filler: { r: 0.25, g: 0.5, b: 1, a: 1, hex: null } }],
      });
      assert(result.success);
      const colors: number[][] = [];
      const renderer: AutoMovieRenderDrawFilm.IRenderer = {
        ...draw.props.renderer,
        getClearColor: (target) => target.setRGB(0, 0, 0),
        getClearAlpha: () => 0.5,
        setClearColor: (color, alpha) => {
          assert(color instanceof THREE.Color);
          colors.push([color.r, color.g, color.b, alpha!]);
        },
        clear: () => { draw.journal.push("clear"); },
      };
      const picture = createDrawFilm({
        ...draw.props, renderer, scene: { ...draw.props.scene, production: result.value },
      });
      assert.equal(picture.placed, null);
      const paint = await prepareDrawFilm(picture);
      paint(draw.lens);
      assert.deepEqual(draw.journal, ["clear"]);
      assert.deepEqual(colors, [[0.25, 0.5, 1, 1], [0, 0, 0, 0.5]]);
    } finally {
      compiler.close();
    }
  });

  test("samples nothing in a pass that averages no samples", async (): Promise<void> => {
    const draw: IPrepareWorld = world(true);
    const plain: IDrawFilm<AutoMovieRenderDrawFilm.IRenderer> = film(draw, null, null);
    const picture: (camera: THREE.Camera) => void = await prepareDrawFilm({
      ...plain,
      props: { ...plain.props, pass: DEPTH_PASS },
    });
    assert.deepEqual(draw.journal, []);
    picture(draw.lens);
    assert.deepEqual(draw.journal, ["surface"]);
  });

  test("samples nothing for a subject without optics", async (): Promise<void> => {
    const draw: IPrepareWorld = world(false);
    const picture: (camera: THREE.Camera) => void = await prepareDrawFilm(
      film(draw, null, null),
    );
    assert.deepEqual(draw.journal, []);
    picture(draw.lens);
    assert.deepEqual(draw.journal, ["beauty 1.5"]);
  });

  test("samples nothing when the shown layer has no weight or the film is not composited", async (): Promise<void> => {
    const draw: IPrepareWorld = world(true);
    const faded: IAutoMoviePlaybackLayer = { ...live, weight: 0 };
    await prepareDrawFilm(film(draw, [faded], null));
    assert.deepEqual(draw.journal, []);
    const plain: IDrawFilm<AutoMovieRenderDrawFilm.IRenderer> = film(draw, null, null);
    await prepareDrawFilm({ ...plain, props: { ...plain.props, film: false } });
    assert.deepEqual(draw.journal, []);
  });
});

function film(
  draw: IPrepareWorld,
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

interface IPrepareWorld {
  journal: string[];
  display: string;
  slots: string[];
  readonly lens: THREE.PerspectiveCamera;
  readonly props: AutoMovieRenderDrawFilm.IProps<AutoMovieRenderDrawFilm.IRenderer>;
}

function world(optics: boolean): IPrepareWorld {
  const lens: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
  const sampled: IAutoMovieFilmOptics = { ev100: 10, toneMapping: "acesFilmic" };
  const state: IPrepareWorld = {
    journal: [],
    display: "",
    slots: [],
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
        ...(optics ? { optics: (): IAutoMovieFilmOptics => sampled } : {}),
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
        clear: (): void => {
          state.display = "";
        },
      },
      beauty: {
        sample: async (
          props: IDrawBeautyLayer,
        ): Promise<IAutoMovieFilmOptics | undefined> => {
          state.journal.push(`sample ${props.seconds}`);
          return props.scene.optics?.(props.seconds);
        },
        draw: (props: IDrawBeautyProps): void => {
          state.display = `beauty ${props.seconds}${props.sampled === undefined ? "" : " sampled"}`;
          state.journal.push(state.display);
        },
        plate: (): void => {},
        hold: (slot: number): void => {
          state.slots[slot] = state.display;
          state.journal.push(`hold ${slot}`);
        },
        composite: (
          layers: readonly AutoMovieRenderTransitionDisplays.IHeldLayer[],
        ): void => {
          state.display = layers
            .map(
              (layer: AutoMovieRenderTransitionDisplays.IHeldLayer): string =>
                `${state.slots[layer.slot]} x${layer.weight}`,
            )
            .join(" + ");
        },
      },
      pass: BEAUTY_PASS,
      values: {},
      surface: (): void => {
        state.display = "surface";
        state.journal.push(state.display);
      },
      seconds: 1.5,
      width: 320,
      height: 180,
      transparent: false,
      film: true,
      camera: (): THREE.Camera => lens,
      configureRaster: (): void => {
        state.journal.push("configure");
      },
      restore: (): void => {
        state.journal.push("restore");
      },
    },
  };
  return state;
}
