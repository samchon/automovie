import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieStagedMotion,
  IAutoMovieStagedSurface,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { prepareStagedWaves } from "./prepareStagedWaves";

/** The positions of a shape are single precision numbers of a few metres. */
const EPSILON: number = 1e-6;

/** The only link of the body stands at the origin of its model. */
const STILL: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1);

/** One wave of 4 m along X with its crest at the origin at second 0, over a surface 1 m up. */
function surface(overrides: Partial<IAutoMovieStagedSurface> = {}): IAutoMovieStagedSurface {
  return {
    statement: { path: ["swell"], passes: [] },
    interval: { start: 0, end: 2 },
    body: 0,
    link: 0,
    place: { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    waves: {
      type: "gerstner",
      level: 0,
      waves: [{ amplitude: 0.25, length: 4, direction: { x: 1, y: 0, z: 0 }, steepness: 0 }],
    },
    gravity: 9.81,
    ...overrides,
  };
}

function motion(...surfaces: IAutoMovieStagedSurface[]): IAutoMovieStagedMotion {
  return { surfaces } as unknown as IAutoMovieStagedMotion;
}

/** Two metres of water, 1 m deep under the surface, beside a deck that is flush with it. */
function pool(): { object: THREE.Group; water: THREE.Mesh; deck: THREE.Mesh } {
  const object: THREE.Group = new THREE.Group();
  const water: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 1, 2));
  const deck: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(8, 1, 8));
  water.position.y = 0.5;
  deck.position.set(5, 0.5, 0);
  object.add(deck, water);
  return { object, water, deck };
}

function cornersOf({ geometry, position }: THREE.Mesh): THREE.Vector3[] {
  const { position: places }: THREE.NormalBufferAttributes = geometry.attributes;
  return Array.from({ length: places!.count }, (_, corner) =>
    new THREE.Vector3().fromBufferAttribute(places!, corner).add(position));
}

describe("prepareStagedWaves", () => {
  test("lifts the still surface of the water by its waves and leaves the floor and the deck", () => {
    const { object, water, deck } = pool();
    const still: THREE.BufferGeometry = deck.geometry;
    const draw = prepareStagedWaves({ object }, STILL)(motion(surface()), 0);
    assert.ok(draw);
    assert.equal(deck.geometry, still);
    draw(0);
    for (const { x, y } of cornersOf(water))
      assert.ok(
        y < 0.5
          ? Math.abs(y) <= EPSILON
          : Math.abs(y - 1 - 0.25 * AutoMovieGeometryMath.cos((Math.PI / 2) * x)) <= EPSILON,
        `${y} at ${x}`,
      );
    assert.ok(Math.abs(Math.max(...cornersOf(water).map(({ y }) => y)) - 1.25) <= EPSILON);
    // After the interval the surface is still again.
    draw(3);
    for (const { y } of cornersOf(water)) assert.ok([0, 1].some((at) => Math.abs(y - at) <= EPSILON));
    assert.deepEqual(readDrawFaults(object), []);
  });

  test("lays the waves flat for a motion without them", () => {
    const { object, water } = pool();
    const bind = prepareStagedWaves({ object }, STILL);
    bind(motion(surface()), 0)!(0);
    assert.equal(bind(motion(), 0), null);
    assert.equal(bind(motion(surface()), 1), null);
    for (const { y } of cornersOf(water)) assert.ok([0, 1].some((at) => Math.abs(y - at) <= EPSILON));
  });

  test("tells waves that no part shows and those that it cannot resolve", () => {
    const { object } = pool();
    const bind = prepareStagedWaves({ object }, STILL);
    const codes = (): string[] => readDrawFaults(object).map(({ code }) => code);
    const place: IAutoMovieStagedSurface["place"] = { ...surface().place, position: { x: 0, y: 3, z: 0 } };
    assert.equal(bind(motion(surface({ place })), 0), null);
    assert.deepEqual(codes(), ["waves-undrawn"]);
    const fine: IAutoMovieStagedSurface["waves"] = {
      type: "gerstner",
      level: 0,
      waves: [{ amplitude: 0.001, length: 0.01, direction: { x: 1, y: 0, z: 0 }, steepness: 0 }],
    };
    assert.ok(bind(motion(surface({ waves: fine })), 0));
    assert.deepEqual(codes(), ["waves-coarse"]);
    assert.ok(bind(motion(surface()), 0));
    assert.deepEqual(codes(), []);
  });

  test("draws the points of a pointed wave toward its crest and turns their normals, along the axes of its surface", (): void => {
    const object: THREE.Group = new THREE.Group();
    const plane: THREE.PlaneGeometry = new THREE.PlaneGeometry(4, 4, 4, 4);
    plane.rotateX(-Math.PI / 2);
    const water: THREE.Mesh = new THREE.Mesh(plane);
    water.position.y = 1;
    object.add(water);
    // Radians in a metre of a wave of 4 m, which draws its points by its steepness over them.
    const k: number = Math.PI / 2;
    const draw = prepareStagedWaves({ object }, STILL)(motion(surface({
      // A quarter turn about Y lays the X of the surface along -Z.
      place: { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } },
      waves: { type: "gerstner", level: 0, waves: [{ amplitude: 0.25, length: 4, direction: { x: 1, y: 0, z: 0 }, steepness: 0.2 * k }] },
    })), 0);
    assert.ok(draw);
    const still: number[] = cornersOf(water).map(({ z }: THREE.Vector3): number => -z);
    draw(0);
    const places: THREE.Vector3[] = cornersOf(water);
    const { normal }: THREE.NormalBufferAttributes = water.geometry.attributes;
    // A quarter of the wave from its crest the water stands still high and falls by its amplitude in a radian.
    const slope: THREE.Vector3 = new THREE.Vector3(0, 1, -0.25 * k).normalize();
    for (const [along, y, z, up] of [
      [0, 1.25, 0, new THREE.Vector3(0, 1, 0)],
      [1, 1, -0.8, slope],
      [-1, 1, 0.8, new THREE.Vector3(0, slope.y, -slope.z)],
    ] as const) {
      const found: number[] = [...still.keys()].filter((at: number): boolean => Math.abs(still[at]! - along) <= EPSILON);
      assert.ok(found.length >= 5);
      for (const at of found) {
        assert.ok(AutoMovieGeometryMath.hypot(places[at]!.y - y, places[at]!.z - z) <= EPSILON, `${along} m from the crest: ${places[at]!.toArray().join()}`);
        assert.ok(new THREE.Vector3().fromBufferAttribute(normal!, at).distanceTo(up) <= EPSILON);
      }
    }
  });

  test("queues partial GPU update ranges for wave-surface vertices without copying static floor or walls", (): void => {
    const object: THREE.Group = new THREE.Group();
    const water: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 1, 2, 4, 4, 4));
    water.position.y = 0.5;
    object.add(water);
    const draw = prepareStagedWaves({ object }, STILL)(motion(surface()), 0);
    assert.ok(draw);
    draw(0);
    const position = water.geometry.getAttribute("position") as THREE.BufferAttribute;
    const normal = water.geometry.getAttribute("normal") as THREE.BufferAttribute;
    position.onUploadCallback();
    normal.onUploadCallback();
    // Mark every floor vertex so a whole-buffer reset is observable even with a manual loop.
    const floor: number[] = [];
    for (let i: number = 0; i < position.count; ++i)
      if (position.getY(i) === -0.5) {
        floor.push(i);
        position.setX(i, 123);
        normal.setX(i, 0.375);
      }
    assert.ok(floor.length > 0);
    const beforePos: Float32Array = Float32Array.from(position.array);
    draw(0.5);
    for (const i of floor) {
      assert.equal(position.getX(i), 123);
      assert.equal(normal.getX(i), 0.375);
    }
    assert.notDeepEqual(position.array, beforePos);
    assert.ok(position.updateRanges.length > 0);
    assert.ok(normal.updateRanges.length > 0);
    const uploadedPos: number = position.updateRanges.reduce((sum, r) => sum + r.count, 0);
    assert.ok(uploadedPos < position.array.length, `uploaded ${uploadedPos} of ${position.array.length}`);
    for (let i: number = 0; i < position.array.length; ++i)
      if (position.array[i] !== beforePos[i])
        assert.ok(position.updateRanges.some((r) => i >= r.start && i < r.start + r.count));
    position.onUploadCallback();
    normal.onUploadCallback();
    assert.deepEqual(position.updateRanges, []);
    assert.deepEqual(normal.updateRanges, []);
  });

  test("Restore wave surfaces once when leaving all active intervals and allow failed seek retries", (): void => {
    // 1. N=8 and 2N=16 inactive seconds after leaving the active interval:
    //    only 1 rest restoration on exit and 0 version increments / scalar resets thereafter.
    for (const steps of [8, 16]) {
      const { object, water } = pool();
      const draw = prepareStagedWaves({ object }, STILL)(motion(surface({ interval: { start: 0, end: 2 } })), 0);
      assert.ok(draw);
      const posAttr = water.geometry.getAttribute("position") as THREE.BufferAttribute;
      const normAttr = water.geometry.getAttribute("normal") as THREE.BufferAttribute;
      // Inclusive endpoints work and backward seek works.
      draw(0);
      const atZero = Float32Array.from(posAttr.array);
      draw(2);
      draw(0);
      assert.deepEqual(posAttr.array, atZero);

      // Leave active interval once -> restores rest and bumps version once.
      const beforeExitPos: number = posAttr.version;
      const beforeExitNorm: number = normAttr.version;
      draw(3);
      assert.equal(posAttr.version, beforeExitPos + 1);
      assert.equal(normAttr.version, beforeExitNorm + 1);
      for (const { y } of cornersOf(water))
        assert.ok([0, 1].some((at) => Math.abs(y - at) <= EPSILON));

      // N / 2N further distinct inactive seconds perform 0 additional restores / uploads
      // (old code performed 2*steps version increments).
      const afterExitPos: number = posAttr.version;
      const afterExitNorm: number = normAttr.version;
      for (let i: number = 1; i <= steps; ++i) draw(3 + i);
      assert.equal(posAttr.version, afterExitPos);
      assert.equal(normAttr.version, afterExitNorm);
      assert.ok(2 * steps > (posAttr.version - afterExitPos) + (normAttr.version - afterExitNorm));

      // Re-entering an active second updates normally again.
      draw(0);
      assert.deepEqual(posAttr.array, atZero);
      assert.equal(posAttr.version, afterExitPos + 1);
    }

    // 2. Overlapping N=8 and 2N=16 surfaces targeting one mesh append in declaration order
    //    without spreading prior entries, and the last declared active surface wins on overlap.
    for (const count of [8, 16]) {
      const { object, water } = pool();
      const surfaces: IAutoMovieStagedSurface[] = Array.from({ length: count }, (_, i: number) =>
        surface({
          statement: { path: [`swell-${i}`], passes: [] },
          interval: { start: 0, end: 2 },
          waves: {
            type: "gerstner",
            level: 0,
            waves: [{ amplitude: 0.01 * (i + 1), length: 4, direction: { x: 1, y: 0, z: 0 }, steepness: 0 }],
          },
        }),
      );
      const draw = prepareStagedWaves({ object }, STILL)(motion(...surfaces), 0);
      assert.ok(draw);
      draw(0);
      const expectedCrest: number = 1 + 0.01 * count;
      const maxY: number = Math.max(...cornersOf(water).map(({ y }) => y));
      assert.ok(Math.abs(maxY - expectedCrest) <= EPSILON, `${maxY} vs ${expectedCrest}`);
    }

    // 3. Retry after a thrown seek succeeds because `drawn` is not committed before sampling finishes.
    const { object, water } = pool();
    const s = surface({ interval: { start: 0, end: 2 } });
    let failOnce: boolean = true;
    const throwingSurface: IAutoMovieStagedSurface = {
      ...s,
      interval: {
        get start(): number {
          return 0;
        },
        get end(): number {
          if (failOnce) {
            failOnce = false;
            throw new Error("transient sampler fault");
          }
          return 2;
        },
      },
    };
    const draw = prepareStagedWaves({ object }, STILL)(motion(throwingSurface), 0);
    assert.ok(draw);
    assert.throws(() => draw(0.5), /transient sampler fault/u);
    // Retrying the exact same second succeeds now.
    draw(0.5);
    assert.ok(Math.max(...cornersOf(water).map(({ y }) => y)) > 1.05);
  });
});
