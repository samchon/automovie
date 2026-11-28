import {
  type AutoMovieEngineXpbdBody,
  type AutoMovieEngineXpbdCollider,
  AutoMovieEngineXpbdWorld,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * The sort-and-sweep broadphase of `AutoMovieEngineXpbdWorld.detect` offers the
 * pair filter exactly the pairs the plain double loop over creation order
 * offered, in that order, so the contacts and their pair indices repeat it bit
 * for bit.
 *
 * Fixture: 37 box colliders on 34 bodies along a line whose creation order runs
 * against x, several sharing one minimum x, three bodies static, three bodies
 * carrying two colliders each.
 *
 * Scenarios:
 *
 * 1. The filter's calls equal the double loop's overlapping, responding pairs in
 *    (first, second) creation order.
 * 2. The contacts' colliders come in that order and their pair indices count the
 *    touching pairs from zero.
 */
export function test_engine_physics_xpbd_broadphase_order(): void {
  const world: AutoMovieEngineXpbdWorld = new AutoMovieEngineXpbdWorld({
    x: 0,
    y: 0,
    z: 0,
  });
  for (let k: number = 0; k < 34; k++) {
    // Creation order runs against x, and every third body repeats a minimum
    // x, so the sweep's order differs from creation order and has ties.
    const x: number = 0.15 * Math.floor((33 - k) / 3) + 0.05 * (k % 2);
    const body: AutoMovieEngineXpbdBody = world.createBody(k % 11 !== 5, {
      position: { x, y: 0.03 * (k % 4), z: 0.02 * (k % 3) },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    });
    body.setMass(
      1,
      { x: 0, y: 0, z: 0 },
      { x: 0.01, y: 0.01, z: 0.01 },
      { x: 0, y: 0, z: 0, w: 1 },
    );
    world.createCollider(body, box(k % 2 ? 0.12 : 0.1), 0.5, 0, false);
    if (k % 13 === 0) world.createCollider(body, box(0.08, 0.1), 0.5, 0, false);
  }
  const calls: string[] = [];
  const contacts: AutoMovieEngineXpbdWorld.IContact[] =
    AutoMovieEngineXpbdWorld.detect(
      world.colliders,
      (
        a: AutoMovieEngineXpbdCollider,
        b: AutoMovieEngineXpbdCollider,
      ): boolean => {
        calls.push(`${a.handle}:${b.handle}`);
        return true;
      },
      0.001,
    );
  const expected: string[] = loop(world.colliders);
  const order: string[] = [
    ...new Set(
      contacts.map(
        (contact: AutoMovieEngineXpbdWorld.IContact): string =>
          `${contact.a.handle}:${contact.b.handle}`,
      ),
    ),
  ];
  const indices: number[] = [
    ...new Set(
      contacts.map(
        (contact: AutoMovieEngineXpbdWorld.IContact): number => contact.pair,
      ),
    ),
  ];
  TestValidator.predicate(
    "the fixture exercises many overlapping pairs",
    expected.length > 40 && order.length > 20,
  );
  TestValidator.equals(
    "the filter sees the double loop's pairs",
    calls,
    expected,
  );
  TestValidator.equals(
    "contacts keep creation pair order and count pairs from zero",
    {
      ordered:
        order.every((key: string): boolean => expected.indexOf(key) !== -1) &&
        isAscending(order.map((key: string): number => expected.indexOf(key))),
      indices,
    },
    {
      ordered: true,
      indices: Array.from(
        { length: order.length },
        (_: unknown, index: number): number => index,
      ),
    },
  );
}

/** The plain double loop's overlapping, responding pairs, by handle. */
function loop(colliders: readonly AutoMovieEngineXpbdCollider[]): string[] {
  const bounds: IAutoMoviePhysicalShapeBounds.IResult[] = colliders.map(
    (
      collider: AutoMovieEngineXpbdCollider,
    ): IAutoMoviePhysicalShapeBounds.IResult => collider.bounds(),
  );
  const out: string[] = [];
  for (let i: number = 0; i < colliders.length; i++)
    for (let j: number = i + 1; j < colliders.length; j++) {
      const a: AutoMovieEngineXpbdCollider = colliders[i]!;
      const b: AutoMovieEngineXpbdCollider = colliders[j]!;
      const p: IAutoMoviePhysicalShapeBounds.IResult = bounds[i]!;
      const q: IAutoMoviePhysicalShapeBounds.IResult = bounds[j]!;
      if (
        a.body === b.body ||
        (!a.body.dynamic && !b.body.dynamic) ||
        p.min.x > q.max.x ||
        q.min.x > p.max.x ||
        p.min.y > q.max.y ||
        q.min.y > p.max.y ||
        p.min.z > q.max.z ||
        q.min.z > p.max.z
      )
        continue;
      out.push(`${a.handle}:${b.handle}`);
    }
  return out;
}

/** Whether the values strictly ascend. */
function isAscending(values: readonly number[]): boolean {
  return values.every(
    (value: number, index: number): boolean =>
      index === 0 || values[index - 1]! < value,
  );
}

/** A cube of the given half-extent, optionally offset along y in its body frame. */
function box(half: number, y: number = 0): IAutoMoviePhysicalShape {
  return {
    id: "box",
    material: "solid",
    kind: "box",
    halfExtents: { x: half, y: half, z: half },
    transform: {
      position: { x: 0, y, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
}
