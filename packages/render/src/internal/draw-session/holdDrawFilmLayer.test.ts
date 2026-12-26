import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePlaybackLayer } from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderDrawFilm } from "../../draw/AutoMovieRenderDrawFilm";
import type { IDrawBeautyLayer } from "../film-compositing/IDrawBeautyLayer";
import type { IDrawBeautyPlateProps } from "../film-compositing/IDrawBeautyPlateProps";
import type { IDrawBeautyProps } from "../film-compositing/IDrawBeautyProps";
import { createStatedProduction } from "../test/engine/createStatedProduction";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { BEAUTY_PASS } from "../render-passes/BEAUTY_PASS";
import { CLAY_PASS } from "../render-passes/CLAY_PASS";
import { GRAPHICS_PASS } from "../render-passes/GRAPHICS_PASS";
import { holdDrawFilmLayer } from "./holdDrawFilmLayer";

describe("holdDrawFilmLayer", (): void => {
  const outgoing: IAutoMoviePlaybackLayer = {
    entry: 0,
    shot: "street",
    time: 3.5,
    weight: 0.25,
    live: false,
  };

  test("samples the layer on a fresh raster, draws it on a configured one and holds it in its slot", async (): Promise<void> => {
    const draw: IHoldWorld = world(BEAUTY_PASS);
    await holdDrawFilmLayer(draw.props, { layer: outgoing, slot: 0, weight: 0.25 });
    assert.deepEqual(draw.journal, [
      "restore",
      "configure",
      "seek 1.5",
      "configure",
      "beauty 1.5",
      "hold 0",
    ]);
    assert.deepEqual(draw.slots, ["beauty 1.5"]);
  });

  test("draws a clay layer in clay and gives the scene its own materials back", async (): Promise<void> => {
    const draw: IHoldWorld = world(CLAY_PASS);
    const own: THREE.Material = new THREE.MeshStandardMaterial();
    const hero: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(), own);
    draw.props.scene.scene.add(hero);
    let drawn: string | undefined;
    await holdDrawFilmLayer(
      {
        ...draw.props,
        surface: (camera: THREE.Camera): void => {
          assert.ok(!Array.isArray(hero.material));
          drawn = hero.material.type;
          draw.props.surface(camera);
        },
      },
      { layer: outgoing, slot: 0, weight: 0.25 },
    );
    assert.deepEqual(draw.journal, [
      "restore",
      "configure",
      "seek 1.5",
      "surface",
      "hold 0",
    ]);
    assert.equal(drawn, "MeshLambertMaterial");
    assert.equal(hero.material, own);
  });

  test("places a graphics layer and draws its plate over no background, then restores the background", async (): Promise<void> => {
    const draw: IHoldWorld = world(GRAPHICS_PASS);
    const backdrop: THREE.Color = new THREE.Color(0xff0000);
    draw.props.scene.scene.background = backdrop;
    await holdDrawFilmLayer(draw.props, { layer: outgoing, slot: 1, weight: 0.25 });
    assert.deepEqual(draw.journal, [
      "restore",
      "configure",
      "seek 1.5",
      "plate 1.5 without background",
      "hold 1",
    ]);
    // Only slot 1 is held; slot 0 stays a hole.
    assert.equal(draw.slots.length, 2);
    assert.equal(0 in draw.slots, false);
    assert.equal(draw.slots[1], "plate 1.5 without background");
    assert.equal(draw.props.scene.scene.background, backdrop);
  });

  test("tells the camera it drew the layer through once the layer is held", async (): Promise<void> => {
    for (const pass of [BEAUTY_PASS, GRAPHICS_PASS, CLAY_PASS]) {
      const draw: IHoldWorld = world(pass);
      const told: THREE.Camera[] = [];
      await holdDrawFilmLayer(
        {
          ...draw.props,
          held: (camera: THREE.Camera): void => {
            told.push(camera);
            draw.journal.push("told");
          },
        },
        { layer: outgoing, slot: 0, weight: 0.25 },
      );
      assert.deepEqual(told, [draw.props.scene.camera]);
      assert.deepEqual(draw.journal.slice(-2), ["hold 0", "told"]);
    }
  });

  test("restores the background when the plate fails", async (): Promise<void> => {
    const draw: IHoldWorld = world(GRAPHICS_PASS);
    const backdrop: THREE.Color = new THREE.Color(0xff0000);
    draw.props.scene.scene.background = backdrop;
    const failure: Error = new Error("plate lost its context");
    await assert.rejects(
      holdDrawFilmLayer(
        {
          ...draw.props,
          beauty: {
            ...draw.props.beauty,
            plate: (): void => {
              throw failure;
            },
          },
        },
        { layer: outgoing, slot: 1, weight: 0.25 },
      ),
      (error: unknown): boolean => error === failure,
    );
    assert.equal(draw.props.scene.scene.background, backdrop);
    assert.deepEqual(draw.slots, []);
  });
});

interface IHoldWorld {
  journal: string[];
  display: string;
  slots: (string | undefined)[];
  readonly props: AutoMovieRenderDrawFilm.IProps<AutoMovieRenderDrawFilm.IRenderer>;
}

function world(pass: IAutoMovieRenderPass): IHoldWorld {
  const lens: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
  const scene: THREE.Scene = new THREE.Scene();
  const state: IHoldWorld = {
    journal: [],
    display: "",
    slots: [],
    props: {
      name: "hero",
      scene: {
        scene,
        camera: lens,
        durationSeconds: 2,
        fps: 24,
        width: 320,
        height: 180,
        production: createStatedProduction({
          duration: 2,
          shots: ["street", "door"],
          seconds: { 1.5: { live: 1, layers: [[0, 3.5, 0.25], [1, 0.375, 0.75]] } },
        }),
        seekShot: async (shot, local, seconds): Promise<void> => {
          assert.deepEqual([shot, local], ["street", 3.5]);
          state.journal.push(`seek ${seconds}`);
        },
        seek: async (seconds: number): Promise<void> => {
          state.journal.push(`seek ${seconds}`);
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
        sample: async (props: IDrawBeautyLayer): Promise<undefined> => {
          await props.seek(props.seconds);
          return undefined;
        },
        draw: (props: IDrawBeautyProps): void => {
          state.display = `beauty ${props.seconds}`;
          state.journal.push(state.display);
        },
        plate: (props: IDrawBeautyPlateProps): void => {
          state.display = `plate ${props.seconds}${scene.background === null ? " without background" : ""}`;
          state.journal.push(state.display);
        },
        hold: (slot: number): void => {
          state.slots[slot] = state.display;
          state.journal.push(`hold ${slot}`);
        },
        composite: (): void => {},
      },
      pass,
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
