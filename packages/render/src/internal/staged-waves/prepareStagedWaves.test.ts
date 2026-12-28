import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieStagedMotion,
  IAutoMovieStagedSurface,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test, vi } from "vitest";

import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { divideEdges } from "./divideEdges";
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
    const beforePos: Float32Array = Float32Array.from(position.array);
    const setSpy = vi.spyOn(Float32Array.prototype, "set");
    try {
      draw(0.5);
      // Must not bulk-copy the entire static rest arrays on every frame.
      assert.equal(setSpy.mock.calls.length, 0);
    } finally {
      setSpy.mockRestore();
    }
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

  test("subdivides edges in divideEdges without per-triangle Array.prototype.map allocations", (): void => {
    const plane: THREE.PlaneGeometry = new THREE.PlaneGeometry(4, 4, 2, 2);
    const mapSpy = vi.spyOn(Array.prototype, "map");
    let divided: THREE.BufferGeometry;
    try {
      divided = divideEdges(plane, (a, b): number => a.distanceTo(b), 0.5);
      assert.equal(mapSpy.mock.calls.length, 0);
    } finally {
      mapSpy.mockRestore();
    }
    assert.ok(divided.index !== null && divided.index.count > plane.index!.count);
    divided.dispose();
    plane.dispose();
  });
});
