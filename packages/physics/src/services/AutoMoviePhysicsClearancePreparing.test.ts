import type { IAutoMovieRigidTransform, IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsClearancePreparing } from "./AutoMoviePhysicsClearancePreparing";

describe("Solids that are asked for distances", (): void => {
  const still = { x: 0, y: 0, z: 0, w: 1 };
  const at = (x: number, y: number, z: number): IAutoMovieRigidTransform => ({ position: { x, y, z }, rotation: still });
  const prepare = (links: readonly AutoMoviePhysicsClearancePreparing.ILink[]): IAutoMovieStagingResult<AutoMoviePhysicsClearancePreparing.IPrepared> =>
    AutoMoviePhysicsClearancePreparing.prepare({ links });

  test("the ball of a link holds every corner of its solids", (): void => {
    const prepared = prepare([
      { parent: -1, line: null, solids: [{ kind: "box", id: "slab", material: "stone", halfExtents: { x: 2, y: 0.1, z: 1 }, transform: at(1, 0, 0) }] },
      { parent: 0, line: { x: 0, y: 1, z: 0 }, solids: [
        { kind: "sphere", id: "one", material: "stone", radius: 0.5, transform: at(0, 0, 0) },
        { kind: "sphere", id: "two", material: "stone", radius: 0.1, transform: at(3, 0, 0) },
      ] },
      { parent: 1, line: null, solids: [] },
    ]);
    assert.ok(prepared.success);
    const { balls } = prepared.value;
    const within = (link: number, x: number, y: number, z: number): boolean => {
      const [cx = 0, cy = 0, cz = 0, radius = 0] = balls.subarray(4 * link, 4 * link + 4);
      return Math.hypot(x - cx, y - cy, z - cz) <= radius + 1e-12;
    };
    for (const x of [-1, 3]) for (const y of [-0.1, 0.1]) for (const z of [-1, 1]) assert.ok(within(0, x, y, z));
    assert.ok(within(1, -0.5, 0, 0) && within(1, 3.1, 0, 0));
    assert.equal(balls[11], 0);
  });

  test("a carrier behind what it carries is refused", (): void => {
    assert.equal(prepare([{ parent: 1, line: null, solids: [] }, { parent: -1, line: null, solids: [] }]).success, false);
  });
});
