import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISupportContact } from "./ISupportContact";
import { prepareSupportRegion } from "./prepareSupportRegion";

const MASS: number = 70;

/** Seven scattered bearings, whose steep cones leave some of them without a load. */
const SCATTERED: readonly ISupportContact[] = [
  {
    point: { x: 0.09304544450391339, y: 1.793303296805035, z: -0.22827996207786722 },
    normal: { x: -0.92364685913999, y: 0.21552664762454488, z: -0.3168986332639455 },
    friction: 0.09593022898581355, pull: 0,
  },
  {
    point: { x: 0.13255629857655438, y: 0.2501771777170604, z: -0.3487272098887373 },
    normal: { x: -0.48072280741386947, y: 0.875584461678018, z: 0.047512449948866574 },
    friction: 0.04260425457852159, pull: 0,
  },
  {
    point: { x: 0.235089070971631, y: 0.969089743201197, z: -0.0345029675096753 },
    normal: { x: -0.858233331444898, y: 0.03925803140427975, z: -0.5117561487341918 },
    friction: 0.5714842246712578, pull: 415.01604441367084,
  },
  {
    point: { x: -0.3298626918484749, y: 1.3960035645384359, z: -0.2559680825825632 },
    normal: { x: 0.4132759644269446, y: -0.39812085801726776, z: -0.8189644434519567 },
    friction: 0.36584598401833607, pull: 0,
  },
  {
    point: { x: -0.10662043635110391, y: 1.6498337917261914, z: 0.06348020749328664 },
    normal: { x: 0.43440620394231677, y: 0.8454775801902981, z: -0.31057834981206345 },
    friction: 0.8284380383921964, pull: 0,
  },
  {
    point: { x: 0.28040951200779973, y: 0.29510825699898796, z: 0.0853367990745868 },
    normal: { x: 0.32276641281868523, y: 0.8299278306251087, z: 0.45501828392940313 },
    friction: 0.7836339495999897, pull: 0,
  },
  {
    point: { x: 0.07206209542791453, y: 0.01881680172812976, z: -0.34708189072417184 },
    normal: { x: 0.016826632597956994, y: 0.9394987818702208, z: -0.3421387193811663 },
    friction: 0.601449315716256, pull: 0,
  },
];

test("both curved rims of an opening end with a proof", () => {
  const region = prepareSupportRegion({ contacts: SCATTERED, tolerance: 1e-4 })({
    x: MASS * 0.3471236181664856, y: MASS * (Gravity.STANDARD + 0.004172514427533636), z: MASS * 0.4114439314750228,
  });
  assert.ok(region.success);
  assert.equal(region.open.length, 2);
  assert.ok(region.load >= 64 * MASS * Gravity.STANDARD, String(region.load));
  // Each edge leaves the opening, so every place along it stays on the inside at last.
  for (const { normal } of region.edges)
    for (const way of region.open) assert.ok(normal.x * way.x + normal.z * way.z < 0);
});
