import { createTestProduction } from "../test/engine/createTestProduction";
import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieFilmLayer, IAutoMovieFilmStack, IAutoMoviePlaybackLayer, IAutoMovieProductionReader } from "@automovie/interface";
import * as THREE from "three";

import { readDrawFaults } from "../draw-faults/readDrawFaults";
import type { IPlanDrawPictureResult } from "./IPlanDrawPictureResult";
import { planDrawLayers } from "./planDrawLayers";
import { planDrawPicture } from "./planDrawPicture";
import { placeDrawLayer } from "./placeDrawLayer";

function edit(): IAutoMovieProductionReader {
  return createTestProduction([
    { shot: "a", duration: 1, dissolve: 0.5 },
    { shot: "b", duration: 1 },
  ]);
}
async function seekShot(): Promise<void> {}

test("planning preserves checked picture sides, shutter limits and refusals", () => {
  const reader = edit();
  for (const second of [0, 1, 1.25, 1.5, 2, -1, 3]) {
    for (const side of ["left", "right", undefined] as const) {
      const result = side ? reader.present(second, side) : reader.read(second);
      const plan = reader.plan(second, side);
      if (!result.success) {
        assert.deepEqual(plan, result);
        continue;
      }
      assert.ok(plan.success);
      const { picture } = result.value;
      const project = (layer: IAutoMovieFilmLayer) => ({
        ...layer, view: { shotId: layer.view.shotId, shotSecond: layer.view.shotSecond },
      });
      assert.deepEqual(plan.value, { ...result.value, picture: picture.type === "blend"
        ? { ...picture, outgoing: project(picture.outgoing), incoming: project(picture.incoming) }
        : picture.type === "play" ? project(picture) : picture });
    }
    for (const id of ["play-0", "play-1", "unknown"]) {
      const layer = reader.layer(id, second);
      assert.deepEqual(reader.layerTime(id, second), layer.success
        ? { success: true, value: layer.value.view.shotSecond } : layer);
      assert.deepEqual(reader.layerClock(id, second), layer.success ? { success: true, value: {
        filmSecond: layer.value.view.staged.sample.second, shotSecond: layer.value.view.shotSecond,
      } } : layer);
      assert.deepEqual(reader.layerCamera(id, second), layer.success ? { success: true, value: {
        camera: layer.value.view.camera, projection: layer.value.view.projection,
      } } : layer);
    }
  }
});

test("repeated seeks and transition handles never copy the retained edit", async () => {
  let layouts = 0;
  let views = 0;
  const production = new Proxy(edit(), {
    get(target, key) {
      if (key === "layout") ++layouts;
      if (key === "read" || key === "present" || key === "layer") ++views;
      return Reflect.get(target, key);
    },
  });
  const handles: number[] = [];
  const scene = {
    production, seek: async () => {},
    seekShot: async (_shot: string, time: number) => { handles.push(time); },
  };
  for (const second of [1.25, 0.5, 1.25, 2, 0.25]) {
    const plan = planDrawPicture("film", scene, second);
    for (const layer of plan.layers ?? [plan.placed])
      await placeDrawLayer("film", scene, layer, second);
  }
  assert.deepEqual(handles, [1.25, 1.25]);
  assert.equal(layouts, 0);
  assert.equal(views, 0);
  assert.equal(production.playId(0, "b"), undefined);
  assert.equal(production.entryIndex("absent"), undefined);
});

test("plans no layers for an uncut subject or a single full live shot", () => {
  assert.equal(planDrawLayers("film", {}, 1.25), null);
  assert.equal(planDrawLayers("film", { production: edit() }, 0.5), null);
});

test("plans both layers of a dissolve, halfway through", () => {
  const layers: IAutoMoviePlaybackLayer[] | null = planDrawLayers("film", { production: edit(), seekShot }, 1.25);
  assert.deepEqual(layers, [
    { entry: 0, shot: "a", time: 1.25, weight: 0.5, live: false },
    { entry: 1, shot: "b", time: 0.25, weight: 0.5, live: true },
  ]);
});

test("shows the live shot alone where the subject cannot place the outgoing one, and names that shot", () => {
  const scene = new THREE.Scene();
  const film = { scene, production: edit() };
  planDrawPicture("film", film, 0.5);
  assert.deepEqual(readDrawFaults(scene), []);
  assert.deepEqual(planDrawPicture("film", film, 1.25), {
    layers: null, shown: null, placed: { entry: 1, shot: "b", time: 0.25, weight: 1, live: true },
  });
  assert.equal(planDrawLayers("film", film, 1.25), null);
  assert.deepEqual(readDrawFaults(scene).map(({ code, about }) => [code, about]), [["shot-unplaced", "a"]]);
});

test("draws a cut without its production on the clock of the film, and names it", () => {
  const scene = new THREE.Scene();
  assert.deepEqual(planDrawPicture("film", { scene, cut: { entries: [], runtime: 2 } }, 1),
    { layers: null, shown: null, placed: null });
  assert.deepEqual(readDrawFaults(scene).map(({ code, about }) => [code, about]), [["shot-unplaced", "cut"]]);
});

test("gives the colour of a gap under a clip the weight that the clip leaves", () => {
  const reader = edit();
  const frame = reader.plan(0.5);
  assert.ok(frame.success && frame.value.picture.type === "play");
  const layer = frame.value.picture;
  function planned(
    r: number,
    weight: number,
    window?: IAutoMovieFilmStack.IWindow,
  ): IPlanDrawPictureResult {
    const picture: IAutoMovieFilmStack<IAutoMovieProductionReader.IClock> = {
      type: "stack", layers: [{ layer, weight: window?.cover ?? 1 - weight, ...(window && { window }) }],
      filler: { entryId: "gap", weight, filler: { r, g: 0, b: 0, a: 1, hex: null } },
    };
    const production = { entryIndex: () => 0, plan: () => ({ success: true, value: { ...frame.value, picture } }) };
    return planDrawPicture("film", { production: production as unknown as IAutoMovieProductionReader, seekShot }, 0.5);
  }
  assert.deepEqual(planned(0.5, 0.25).backdrop, { type: "color", color: { r: 0.5, g: 0, b: 0, a: 1, hex: null }, weight: 0.25 });
  assert.equal(planned(0.5, 0.25).layers?.[0]?.weight, 0.75);
  // A clip in a window lies over the gap.
  const all = { left: 0, top: 0, right: 1, bottom: 1 };
  const inset = planned(0.5, 1, { cover: 0.5, crop: all, place: { ...all, right: 0.5 }, matte: null });
  assert.equal(inset.backdrop?.weight, 1);
  assert.equal(inset.layers?.[0]?.window?.place.right, 0.5);
  // Black is what a fade shows, and an opaque clip hides the gap.
  assert.equal(planned(0, 0.25).backdrop, undefined);
  assert.equal(planned(0.5, 0).backdrop, undefined);
});

test("shows the heavier layer, the incoming one on a tie, and places the live entry otherwise", () => {
  const blended: IPlanDrawPictureResult = planDrawPicture("film", { production: edit(), seekShot }, 1.25);
  assert.equal(blended.shown?.shot, "b");
  assert.equal(blended.placed, blended.shown);
  const plain: IPlanDrawPictureResult = planDrawPicture("film", { production: edit() }, 0.5);
  assert.deepEqual([plain.layers, plain.shown, plain.placed], [null, null, { entry: 0, shot: "a", time: 0.5, weight: 1, live: true }]);
  assert.deepEqual(planDrawPicture("film", {}, 0.5), { layers: null, shown: null, placed: null });
});
