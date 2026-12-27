import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieFilmStack, IAutoMoviePlaybackLayer, IAutoMovieProductionReader } from "@automovie/interface";
import * as THREE from "three";

import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { createStatedProduction } from "../test/engine/createStatedProduction";
import type { IPlanDrawPictureResult } from "./IPlanDrawPictureResult";
import { planDrawLayers } from "./planDrawLayers";
import { planDrawPicture } from "./planDrawPicture";
import { placeDrawLayer } from "./placeDrawLayer";

/** Shot `a` for a second, then shot `b`, over whose first half second `a` dissolves. */
function edit(): IAutoMovieProductionReader {
  return createStatedProduction({
    duration: 2,
    shots: ["a", "b"],
    seconds: {
      0.25: { live: 0, layers: [[0, 0.25, 1]] },
      0.5: { live: 0, layers: [[0, 0.5, 1]] },
      1.125: { live: 1, shown: 0, layers: [[0, 1.125, 0.75], [1, 0.125, 0.25]] },
      1.25: { live: 1, layers: [[0, 1.25, 0.5], [1, 0.25, 0.5]] },
      2: { live: 1, layers: [[1, 1, 1]] },
    },
  });
}
async function seekShot(): Promise<void> {}

test("repeated seeks and transition handles never copy the retained edit", async () => {
  const seeks: number[] = [];
  const handles: [string, number][] = [];
  const scene = {
    // It throws at every question that would copy the edit or a shot.
    production: edit(),
    seek: async (second: number) => { seeks.push(second); },
    seekShot: async (shot: string, time: number) => { handles.push([shot, time]); },
  };
  for (const second of [1.25, 0.5, 1.25, 2, 0.25]) {
    const plan = planDrawPicture("film", scene, second);
    for (const layer of plan.layers ?? [plan.placed])
      await placeDrawLayer("film", scene, layer, second);
  }
  assert.deepEqual(handles, [["a", 1.25], ["a", 1.25]]);
  assert.deepEqual(seeks, [1.25, 0.5, 1.25, 2, 0.25]);
});

test("plans no layers for an uncut subject or a single full live shot", () => {
  assert.equal(planDrawLayers("film", {}, 1.25), null);
  assert.equal(planDrawLayers("film", { production: edit() }, 0.5), null);
});

test("plans both layers of a dissolve on the clock of each shot", () => {
  const layers: IAutoMoviePlaybackLayer[] | null = planDrawLayers("film", { production: edit(), seekShot }, 1.125);
  assert.deepEqual(layers, [
    { entry: 0, shot: "a", time: 1.125, weight: 0.75, live: false },
    { entry: 1, shot: "b", time: 0.125, weight: 0.25, live: true },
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
  function planned(
    r: number,
    weight: number,
    window?: IAutoMovieFilmStack.IWindow,
  ): IPlanDrawPictureResult {
    const picture: IAutoMovieFilmStack<IAutoMovieProductionReader.IClock> = {
      type: "stack",
      layers: [{
        layer: { type: "play", entryId: "play-0", view: { shotId: "a", shotSecond: 0.5 } },
        weight: window?.cover ?? 1 - weight,
        ...(window && { window }),
      }],
      filler: { entryId: "gap", weight, filler: { r, g: 0, b: 0, a: 1, hex: null } },
    };
    const production = {
      entryIndex: () => 0,
      plan: () => ({ success: true, value: { productionSecond: 0.5, live: "play-0", shown: "play-0", picture } }),
    };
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

test("shows the layer that the film shows, and places the live entry of a plain second", () => {
  const scene = { production: edit(), seekShot };
  const outgoing: IPlanDrawPictureResult = planDrawPicture("film", scene, 1.125);
  assert.equal(outgoing.shown?.shot, "a");
  assert.equal(outgoing.placed, outgoing.shown);
  assert.equal(planDrawPicture("film", scene, 1.25).shown?.shot, "b");
  const plain: IPlanDrawPictureResult = planDrawPicture("film", { production: edit() }, 0.5);
  assert.deepEqual([plain.layers, plain.shown, plain.placed], [null, null, { entry: 0, shot: "a", time: 0.5, weight: 1, live: true }]);
  assert.deepEqual(planDrawPicture("film", {}, 0.5), { layers: null, shown: null, placed: null });
});
