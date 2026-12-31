import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareSupportRegion } from "../support-region/prepareSupportRegion";
import { pressesWithin } from "./pressesWithin";

const NEAR: number = 1e-5;

interface IPlate {
  /** Half of its sides, and how high the middle of the body lies above it, metres. */
  readonly half: readonly [number, number];
  readonly height: number;
  readonly friction: number;
}

/** Four corners below the middle of a body. */
const corners = ({ half: [x, z], height, friction }: IPlate) =>
  [[x, z], [x, -z], [-x, -z], [-x, z]].map(([a, b]) => ({
    point: AutoMovieGeometryVector3.create(a!, -height, b!), normal: AutoMovieGeometryVector3.create(0, 1, 0), friction, pull: 0,
  }));

const PLATES: readonly IPlate[] = [
  { half: [0.1, 0.1], height: 0.1, friction: 0.5 },
  { half: [0.05, 0.08], height: 0.2, friction: 1 },
  { half: [30, 80], height: 10, friction: 0.1 },
];

/** A force through the middle of the body with a part of its way to the side. */
const leaning = (x: number, z: number, size: number = 20): IAutoMovieVector3 => AutoMovieGeometryVector3.create(size * x, size, size * z);

describe("contacts that give a force by shares of it", (): void => {
  test("they do up to the friction and up to the tipping, along every side", (): void => {
    for (const plate of PLATES)
      for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const tips: number = (x === 0 ? plate.half[1] : plate.half[0]) / plate.height;
        const most: number = Math.min(plate.friction, tips);
        const gives = (part: number): boolean => pressesWithin(
          corners(plate), { force: leaning(x * part * most, z * part * most), point: AutoMovieGeometryVector3.create(0, 0, 0), twist: 0 }, NEAR * plate.height,
        );
        assert.deepEqual([gives(0), gives(0.999), gives(1.001)], [true, true, false], `${JSON.stringify(plate)} along ${x} ${z}`);
      }
  });

  test("what they give lies in the region that the whole search finds", (): void => {
    let proven: number = 0;
    for (const plate of PLATES) {
      const contacts = corners(plate);
      const region = prepareSupportRegion({ contacts, tolerance: 1e-4 * plate.height });
      for (let step: number = 0; step < 64; ++step) {
        // Two steps without a common part spread the slopes over a square of 1.2 to each side.
        const force: IAutoMovieVector3 = leaning(-1.2 + (2.4 * ((step * 5) % 64)) / 63, -1.2 + (2.4 * ((step * 23) % 64)) / 63);
        const point: IAutoMovieVector3 = AutoMovieGeometryVector3.create(0, 0, 0);
        if (!pressesWithin(contacts, { force, point, twist: 0 }, NEAR * plate.height)) continue;
        ++proven;
        const room = region(force, 0);
        assert.ok(room.success, JSON.stringify({ plate, force }));
        assert.ok(room.edges.every(({ normal, offset }) => AutoMovieGeometryVector3.dot(normal, point) <= offset + 1e-4 * plate.height), JSON.stringify({ plate, force }));
      }
    }
    assert.ok(proven > 10, `${proven} proven`);
  });

  test("it proves nothing of a twist, at one point, along one edge, for a pull or beside one cone", (): void => {
    const [plate] = PLATES as readonly [IPlate];
    const line = { force: leaning(0, 0), point: AutoMovieGeometryVector3.create(0, 0, 0), twist: 0 };
    assert.equal(pressesWithin(corners(plate), line, NEAR), true);
    for (const twist of [0.01, -0.01]) assert.equal(pressesWithin(corners(plate), { ...line, twist }, NEAR), false);
    assert.equal(pressesWithin(corners(plate), { ...line, twist: 1e-7 }, NEAR), true);
    for (const count of [1, 2]) assert.equal(pressesWithin(corners(plate).slice(0, count), line, NEAR), false);
    assert.equal(pressesWithin(corners(plate), { ...line, force: leaning(0, 0, -20) }, NEAR), false);
    const tilted = corners(plate).map((one, index) => (index === 0 ? { ...one, normal: AutoMovieGeometryVector3.create(0.6, 0.8, 0) } : one));
    assert.equal(pressesWithin(tilted, line, NEAR), false);
    assert.equal(pressesWithin(tilted.map((one) => ({ ...one, friction: 0.8 })), line, NEAR), true);
  });
});
