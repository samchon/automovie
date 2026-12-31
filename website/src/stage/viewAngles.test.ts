import {
  AutoMovieRenderSubjectViewpoint,
  type IAutoMovieRenderViewerViewpoint,
} from "@automovie/render";
import assert from "node:assert/strict";
import { test } from "vitest";

import { NamedView } from "./NamedView";
import { viewAngles } from "./viewAngles";

test("maps every button to its published side without sharing the returned object", () => {
  const expected = {
    "three-quarter": [45, 20], front: [0, 0], right: [90, 0],
    back: [180, 0], left: [270, 0], top: [0, 90],
  } as const;
  for (const name of NamedView.NAMES) {
    const [azimuth, elevation] = expected[name];
    const first = viewAngles(name);
    first.azimuth = -1;
    assert.deepEqual(viewAngles(name), { azimuth, elevation });
  }
});

test("the drawing library publishes a place of its own for every named view", () => {
  const places: string[] = NamedView.NAMES.map((name: NamedView.Name): string => {
    const { azimuth, elevation }: viewAngles.IAngles = viewAngles(name);
    assert.ok(Number.isFinite(azimuth) && Math.abs(elevation) <= 90, name);
    return `${azimuth} ${elevation}`;
  });
  assert.equal(new Set(places).size, NamedView.NAMES.length);
  assert.deepEqual(viewAngles("right"), { azimuth: 90, elevation: 0 }, "the right is +X");
});

test("the six displayed choices match the eight published views and account for the omitted inspection views", () => {
  const published: readonly IAutoMovieRenderViewerViewpoint[] =
    AutoMovieRenderSubjectViewpoint.autoMovieViewerNamedViewpoints();
  assert.equal(published.length, 8);
  assert.equal(new Set(published.map(({ id }) => id)).size, 8);
  const byId = new Map(published.map((view) => [view.id, view]));
  for (const name of NamedView.NAMES) {
    const publishedView = byId.get(name);
    if (publishedView === undefined) assert.fail(name);
    assert.deepEqual(viewAngles(name), {
      azimuth: publishedView.azimuthDeg,
      elevation: publishedView.elevationDeg,
    });
    assert.equal(NamedView.label(name), name[0]!.toUpperCase() + name.slice(1));
  }
  const omitted: readonly string[] = published
    .map(({ id }) => id)
    .filter((id) => !NamedView.NAMES.some((name) => name === id));
  assert.deepEqual([...omitted].sort(), ["bottom", "three-quarter-back"]);
  assert.deepEqual([...NamedView.NAMES], ["three-quarter", "front", "right", "back", "left", "top"]);
});
