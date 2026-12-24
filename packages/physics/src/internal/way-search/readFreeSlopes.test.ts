import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { IWaySearch } from "./IWaySearch";
import type { IWaySite } from "./IWaySite";
import { prepareWaySearch } from "./prepareWaySearch";
import { readFreeSlopes } from "./readFreeSlopes";

describe("Departures that leave the shifts of a site as they are", (): void => {
  const still = { x: 0, y: 0, z: 0, w: 1 };
  /** A ball that each freedom shifts along its own direction, one that stands ahead of it, and one that stands aslant. */
  const prepare = (ways: readonly (readonly [number, number, number])[], costs: readonly number[]): IWaySearch => {
    const links = [0, 1, 2].map(() => ({
      parent: -1, line: null,
      solids: [{ kind: "sphere" as const, id: "ball", material: "stone", radius: 0.1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: still } }],
    }));
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({ links });
    assert.ok(prepared.success);
    return prepareWaySearch({
      bodies: prepared.value, interval: { start: 0, end: 1 }, stages: [{ until: 1, pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }, { type: "apart", a: 0, b: 2, gap: 0 }] }],
      freedoms: costs.map((cost) => ({ cost })), slack: 0.001, extra: [], most: 1000,
      pose: (_second, _departures, out) => {
        out.set([0, 0, 0, ...Object.values(still), 0.1, 0, 0, ...Object.values(still), 0.3, 0.4, 0, ...Object.values(still)]);
        return true;
      },
      lean: (_second, _departures, link, _point, out) => out.set(link === 0 ? ways.flat() : ways.flatMap(() => [0, 0, 0])),
      room: (_second, out) => out.set(ways.flatMap(() => [-1, 1])),
    });
  };
  const site: IWaySite = {
    index: 0, share: 0.5, points: new Float64Array(6), between: Float64Array.of(0.1, 0, 0),
    directions: [Float64Array.of(0, 1, 0), Float64Array.of(0, 0, 1)], extent: 0.2, room: Float64Array.of(-1, 1, -1, 1, -1, 1), free: null,
  };

  test("a body that only shifts has the way along its motion alone, at its whole strength", (): void => {
    const search = prepare([[1, 0, 0], [0, 1, 0], [0, 0, 1]], [1, 2, 3]);
    for (const other of [0, 1]) {
      const found = readFreeSlopes(search, site, other);
      assert.equal(found.length, 1);
      const [along = 0, up = 0, side = 0] = found[0] ?? [];
      assert.ok(Math.abs(up) < 1e-12 && Math.abs(side) < 1e-12);
      // The slope toward the slanted ball is (0.6, 0.8, 0), whose squared length by the costs is 0.36 + 0.64 / 2.
      assert.ok(Math.abs(Math.abs(along) - (other === 0 ? 1 : Math.sqrt(0.68))) < 1e-9);
    }
  });

  test("none of them moves the shifts, and they do not move each other", (): void => {
    const ways = [[1, 0.2, 0], [0.3, 1, 0.1], [0, 0.4, 1], [0.7, -0.5, 0.2], [-0.2, 0.6, 0.9]] as const;
    const costs = [1, 4, 0.5, 2, 3];
    const found = readFreeSlopes(prepare(ways, costs), site, 1);
    // A point has three directions, two of which are held.
    assert.equal(found.length, 1);
    for (const axis of [1, 2] as const)
      assert.ok(Math.abs((found[0] ?? new Float64Array(5)).reduce((sum, value, k) => sum + (value * (ways[k]?.[axis] ?? 0)) / (costs[k] ?? 1), 0)) < 1e-12);
  });

  test("where the shifts take all freedoms nothing is free", (): void => {
    assert.equal(readFreeSlopes(prepare([[0, 1, 0], [0, 0, 1]], [1, 1]), { ...site, room: Float64Array.of(-1, 1, -1, 1) }, 1).length, 0);
  });
});
