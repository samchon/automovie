import assert from "node:assert/strict";
import { test } from "vitest";

import { ViewOrbit } from "./ViewOrbit";

/** The camera stands five metres ahead of a point one metre up. */
function orbit(): ViewOrbit {
  return new ViewOrbit({ eye: { x: 0, y: 1, z: 5 }, target: { x: 0, y: 1, z: 0 } }, 40);
}

function near(of: ViewOrbit, x: number, y: number, z: number): void {
  const at = of.camera.position;
  assert.ok(
    Math.hypot(at.x - x, at.y - y, at.z - z) < 1e-9,
    `${at.toArray().join(", ")} is not ${x}, ${y}, ${z}`,
  );
}

test("the camera begins at its eye and returns to it", (): void => {
  const view = orbit();
  near(view, 0, 1, 5);
  view.turn(70, 20, 1.2);
  view.reset();
  near(view, 0, 1, 5);
});

test("a quarter turn puts the camera on the left side of a person who faces it", (): void => {
  const view = orbit();
  view.turn(90, 2, 1);
  const elevation = 2 * Math.PI / 180;
  near(view, 5 * Math.cos(elevation), 1 + 5 * Math.sin(elevation), 0);
});

test("the camera stays above the floor, off the vertical and within reach", (): void => {
  const view = orbit();
  view.turn(0, -90, 0.01);
  const low = 2 * Math.PI / 180;
  near(view, 0, 1 + 2 * Math.sin(low), 2 * Math.cos(low));
  view.turn(0, 180, 1000);
  const high = 85 * Math.PI / 180;
  near(view, 0, 1 + 12.5 * Math.sin(high), 12.5 * Math.cos(high));
});
