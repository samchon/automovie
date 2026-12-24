import { AutoMovieRenderSubjectViewpoint, type IAutoMovieRenderViewerViewpoint } from "@automovie/render";
import assert from "node:assert/strict";
import { test } from "vitest";

import { NamedView } from "./NamedView";

test("every view stands where the drawing library puts the view of its name", () => {
  const published: Map<string, IAutoMovieRenderViewerViewpoint> = new Map(
    AutoMovieRenderSubjectViewpoint.autoMovieViewerNamedViewpoints().map(
      (view): [string, IAutoMovieRenderViewerViewpoint] => [view.id, view],
    ),
  );
  for (const [name, { azimuth, elevation }] of Object.entries(NamedView.ANGLES)) {
    const view: IAutoMovieRenderViewerViewpoint | undefined = published.get(name === "side" ? "right" : name);
    assert.ok(view, name);
    assert.deepEqual([azimuth, elevation], [view.azimuthDeg, view.elevationDeg], name);
  }
});

test("a view's direction is a unit vector that rises by its elevation", () => {
  for (const name of Object.keys(NamedView.ANGLES) as NamedView.Name[]) {
    const [x, y, z]: [number, number, number] = NamedView.toward(name);
    const { azimuth, elevation }: NamedView.IAngles = NamedView.ANGLES[name];
    assert.ok(Math.abs(Math.hypot(x, y, z) - 1) < 1e-12, name);
    assert.ok(Math.abs(y - Math.sin((elevation * Math.PI) / 180)) < 1e-12, name);
    if (elevation < 90)
      assert.ok(Math.abs(((Math.atan2(x, z) * 180) / Math.PI + 360 - azimuth) % 360) < 1e-9, name);
  }
});
