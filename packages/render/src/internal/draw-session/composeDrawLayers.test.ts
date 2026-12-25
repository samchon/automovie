import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePlaybackLayer } from "@automovie/interface";

import { composeDrawLayers } from "./composeDrawLayers";

describe("composeDrawLayers", (): void => {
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

  test("composes nothing outside a transition", (): void => {
    assert.equal(composeDrawLayers(null, live), null);
  });

  test("keeps plan order, slots the live layer second and places the shown layer last", (): void => {
    assert.deepEqual(composeDrawLayers([outgoing, live], live), {
      layers: [
        { layer: outgoing, slot: 0, weight: 0.25 },
        { layer: live, slot: 1, weight: 0.75 },
      ],
      beforeShown: [{ layer: outgoing, slot: 0, weight: 0.25 }],
      shown: { layer: live, slot: 1, weight: 0.75 },
    });
  });

  test("gives every layer its own slot where blends overlap", (): void => {
    const later: IAutoMoviePlaybackLayer = { ...outgoing, entry: 2, shot: "yard", time: 0.25 };
    assert.deepEqual(
      composeDrawLayers([outgoing, live, later], live)?.layers.map(({ slot }): number => slot),
      [0, 1, 2],
    );
  });

  test("drops layers of no weight and reports no shown layer when the shown one is dropped", (): void => {
    const faded: IAutoMoviePlaybackLayer = { ...live, weight: 0 };
    assert.deepEqual(composeDrawLayers([outgoing, faded], faded), {
      layers: [{ layer: outgoing, slot: 0, weight: 0.25 }],
      beforeShown: [{ layer: outgoing, slot: 0, weight: 0.25 }],
      shown: null,
    });
  });

  test("hands on the window of a layer", (): void => {
    const all = { left: 0, top: 0, right: 1, bottom: 1 };
    const window = { cover: 0.75, crop: all, place: { ...all, left: 0.5 }, matte: null };
    assert.equal(composeDrawLayers([outgoing, { ...live, window }], outgoing)?.beforeShown[0]?.window, window);
  });

  test("matches the shown layer by identity, not by equal fields", (): void => {
    const copy: IAutoMoviePlaybackLayer = { ...live };
    const composed: ReturnType<typeof composeDrawLayers> = composeDrawLayers(
      [outgoing, live],
      copy,
    );
    assert.equal(composed?.shown, null);
    assert.equal(composed?.beforeShown.length, 2);
  });
});
