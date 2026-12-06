import type {
  IAutoMovieFilmOptics,
  IAutoMoviePlaybackLayer,
} from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieRenderDrawFilm } from "../../draw/AutoMovieRenderDrawFilm";
import type { AutoMovieRenderTransitionDisplays } from "../../scene/AutoMovieRenderTransitionDisplays";
import type { IDrawBeautyLayer } from "../film-compositing/IDrawBeautyLayer";
import type { IDrawBeautyProps } from "../film-compositing/IDrawBeautyProps";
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
      shade: "beauty",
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
