import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsBalance } from "../../operations/AutoMoviePhysicsBalance";

const TOLERANCE: number = 1e-4;
const DOWN: IAutoMovieVector3 = { x: 0, y: 100, z: 0 };

/** Corners of level patches with their half widths, all with one friction. */
function patches(
  friction: number,
  ...places: readonly (readonly [x: number, y: number, z: number, half: number])[]
): AutoMoviePhysicsBalance.ISupportContact[] {
  return places.flatMap(([x, y, z, half]) =>
    [-half, half].flatMap((dx) => [-half, half].map((dz) => ({
      point: { x: x + dx, y, z: z + dz }, normal: { x: 0, y: 1, z: 0 }, friction, pull: 0,
    }))));
}

function distanceOf(
  contacts: readonly AutoMoviePhysicsBalance.ISupportContact[],
  place: IAutoMovieVector3,
  force: IAutoMovieVector3 = DOWN,
  twist: number = 0,
): number | null {
  const read = AutoMoviePhysicsBalance.prepareSupportDistance({ contacts, tolerance: TOLERANCE })(force, twist, place);
  assert.ok(read.success);
  return read.distance;
}

/** The distance from the sides and corners of the whole outline. */
function outlinedOf(
  contacts: readonly AutoMoviePhysicsBalance.ISupportContact[],
  place: IAutoMovieVector3,
  force: IAutoMovieVector3,
  twist: number,
): number {
  const region = AutoMoviePhysicsBalance.prepareSupportOutline({ contacts, tolerance: TOLERANCE })(force, twist);
  assert.ok(region.success);
  // The line of the force carries a corner to the height of the place.
  const corners = region.corners.map(({ point }) => ({
    x: point.x + ((place.y - point.y) * force.x) / force.y,
    z: point.z + ((place.y - point.y) * force.z) / force.y,
  }));
  const beyond: number = Math.max(...region.edges.map(({ normal, offset }) =>
    normal.x * place.x + normal.y * place.y + normal.z * place.z - offset));
  if (beyond <= 0) return 0;
  return Math.min(...corners.map((from, index) => {
    const to = corners[(index + 1) % corners.length]!;
    const x: number = to.x - from.x;
    const z: number = to.z - from.z;
    const part: number = Math.min(1, Math.max(0, ((place.x - from.x) * x + (place.z - from.z) * z) / (x * x + z * z || 1)));
    return Math.hypot(from.x + part * x - place.x, from.z + part * z - place.z);
  }));
}

describe("prepareSupportDistance", (): void => {
  test("a square tells its side, its corner and its inside", (): void => {
    const square = patches(0.5, [0, 0, 0, 1]);
    for (const [place, expected] of [
      [{ x: 3, y: 0, z: 0.25 }, 2],
      [{ x: 4, y: 7, z: 5 }, 5],
      [{ x: 0.4, y: 0, z: -0.3 }, 0],
      [{ x: 0, y: 0, z: 0 }, 0],
      [{ x: 1, y: 0, z: 1 }, 0],
    ] as const) {
      const distance = distanceOf(square, place);
      assert.ok(distance !== null && Math.abs(distance - expected) <= 1e-9, `${JSON.stringify(place)}: ${distance}`);
    }
  });

  test("steps of other heights under a load that leans and turns are as far as their outline", (): void => {
    const steps = patches(0.7, [-0.4, 0, 0, 0.1], [0.3, 0.25, 0.2, 0.08], [0.1, 0.6, -0.4, 0.05]);
    for (const [force, twist] of [[DOWN, 0], [{ x: 25, y: 100, z: -10 }, 0], [{ x: -12, y: 100, z: 8 }, 3]] as const)
      for (let turn: number = 0; turn < 12; ++turn) {
        const place: IAutoMovieVector3 = {
          x: 1.5 * Math.cos((turn * Math.PI) / 6), y: 0.9, z: 1.5 * Math.sin((turn * Math.PI) / 6),
        };
        const distance = distanceOf(steps, place, force, twist);
        const expected: number = outlinedOf(steps, place, force, twist);
        assert.ok(distance !== null && Math.abs(distance - expected) <= TOLERANCE, `${turn}: ${distance}, ${expected}`);
      }
  });

  test("the order of the questions and a longer metre change nothing", (): void => {
    const steps = patches(0.7, [-0.4, 0, 0, 0.1], [0.3, 0.25, 0.2, 0.08]);
    const read = AutoMoviePhysicsBalance.prepareSupportDistance({ contacts: steps, tolerance: TOLERANCE });
    const places: readonly IAutoMovieVector3[] = [{ x: 1, y: 0.5, z: 0 }, { x: -0.1, y: 0.5, z: 0.9 }, { x: 0, y: 0.5, z: 0.1 }];
    const first = places.map((place) => read(DOWN, 0, place));
    assert.deepEqual([...places].reverse().map((place) => read(DOWN, 0, place)).reverse(), first);
    const long = AutoMoviePhysicsBalance.prepareSupportDistance({
      contacts: steps.map(({ point: { x, y, z }, ...rest }) => ({ ...rest, point: { x: 8 * x, y: 8 * y, z: 8 * z } })),
      tolerance: 8 * TOLERANCE,
    });
    for (const [index, { x, y, z }] of places.entries()) {
      const near = first[index]!;
      const far = long(DOWN, 0, { x: 8 * x, y: 8 * y, z: 8 * z });
      assert.ok(near.success && far.success && Math.abs(far.distance! - 8 * near.distance!) <= 8 * TOLERANCE);
    }
  });

  test("it searches fewer directions than an outline of the same contacts", (): void => {
    let reads: number = 0;
    const contacts = patches(0.7, [-0.4, 0, 0, 0.1], [0.3, 0.25, 0.2, 0.08], [0.1, 0.6, -0.4, 0.05])
      .map((contact) => ({ ...contact, normal: { y: 1, z: 0, get x(): number { ++reads; return 0; } } }));
    // Each force that a search tries reads the normal of its contact.
    const count = (read: () => unknown): number => {
      reads = 0;
      read();
      return reads;
    };
    const props = { contacts, tolerance: TOLERANCE };
    const outline = AutoMoviePhysicsBalance.prepareSupportOutline(props);
    const distance = AutoMoviePhysicsBalance.prepareSupportDistance(props);
    for (const force of [DOWN, { x: 25, y: 100, z: -10 }]) {
      const whole: number = count(() => outline(force));
      for (const place of [{ x: 1.5, y: 0.9, z: 0.2 }, { x: -0.3, y: 0.9, z: -1.2 }, { x: 0, y: 0.9, z: 0 }]) {
        const near: number = count(() => distance(force, 0, place));
        assert.ok(near > 0 && 2 * near < whole, `${near} of ${whole}`);
      }
    }
  });

  test("a load that nothing bears is refused, and an opening without an end tells no distance", (): void => {
    const level = patches(0.2, [0, 0, 0, 1]);
    const refused = AutoMoviePhysicsBalance.prepareSupportDistance({ contacts: level, tolerance: TOLERANCE })(
      { x: 50, y: 100, z: 0 }, 0, { x: 0, y: 1, z: 0 });
    assert.equal(refused.success, false);
    // Two walls that face each other brace without a limit, so the load may lie anywhere between their friction.
    const walls: AutoMoviePhysicsBalance.ISupportContact[] = [-1, 1].flatMap((sign) =>
      [0.9, 1.1].flatMap((y) => [-0.1, 0.1].map((z) => ({
        point: { x: -sign * 0.5, y, z }, normal: { x: sign, y: 0, z: 0 }, friction: 0.8, pull: 0,
      }))));
    const region = AutoMoviePhysicsBalance.prepareSupportRegion({ contacts: walls, tolerance: TOLERANCE })(DOWN);
    assert.ok(region.success && region.open.length > 0);
    const [{ x, z }] = region.open as readonly [IAutoMovieVector3];
    assert.equal(distanceOf(walls, { x: 9 * x, y: 1, z: 9 * z }), null);
  });
});
