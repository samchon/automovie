import type {
  IAutoMovieStagedMotion,
  IAutoMovieStagedSurface,
} from "@automovie/interface";
import { AutoMoviePhysicsFluidWaves } from "@automovie/physics";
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
          : Math.abs(y - 1 - 0.25 * Math.cos((Math.PI / 2) * x)) <= EPSILON,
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

  test("matches Lagrangian particle positions and analytical Eulerian surface normals for steep multi-wave swells and wind seas", (): void => {
    const cases: readonly IAutoMovieStagedSurface["waves"][] = [
      {
        type: "gerstner",
        level: 0,
        waves: [
          { amplitude: 0.18, length: 4, direction: { x: 1, y: 0, z: 0.3 }, steepness: 0.32, phase: 25 },
          { amplitude: 0.09, length: 2.5, direction: { x: -0.4, y: 0, z: 1 }, steepness: 0.22, phase: -60 },
        ],
      },
      {
        type: "sea",
        level: 0,
        wind: { x: 6, y: 0, z: 2 },
        shortest: 1.5,
        count: 8,
        choppiness: 0.55,
        seed: "wave-parity-7",
      },
    ];
    for (const waves of cases) {
      const object: THREE.Group = new THREE.Group();
      const plane: THREE.PlaneGeometry = new THREE.PlaneGeometry(3, 3, 6, 6);
      plane.rotateX(-Math.PI / 2);
      const water: THREE.Mesh = new THREE.Mesh(plane);
      water.position.y = 1;
      object.add(water);
      const spec: IAutoMovieStagedSurface = surface({ waves });
      const draw = prepareStagedWaves({ object }, STILL)(motion(spec), 0);
      assert.ok(draw);
      // Capture rest horizontal coordinates of the subdivided mesh before waving.
      const restPos: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
        water.geometry.attributes.position!;
      const restPlan: readonly [number, number][] = Array.from(
        { length: restPos.count },
        (_, i): [number, number] => [restPos.getX(i), restPos.getZ(i)],
      );
      const prepared: ReturnType<typeof AutoMoviePhysicsFluidWaves.prepare> =
        AutoMoviePhysicsFluidWaves.prepare(waves, spec.gravity);
      assert.ok(prepared.success);
      const t: number = 0.65;
      draw(t);
      const pos: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
        water.geometry.attributes.position!;
      const norm: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
        water.geometry.attributes.normal!;
      for (let i: number = 0; i < pos.count; ++i) {
        const [x0, z0]: [number, number] = restPlan[i]!;
        const expectedPoint = prepared.value.particle(x0, z0, t);
        const px: number = pos.getX(i);
        const py: number = pos.getY(i);
        const pz: number = pos.getZ(i);
        assert.ok(
          Math.abs(px - expectedPoint.x) <= 1e-5 &&
            Math.abs(py - expectedPoint.y) <= 1e-5 &&
            Math.abs(pz - expectedPoint.z) <= 1e-5,
          `particle mismatch at (${x0}, ${z0}): got (${px}, ${py}, ${pz}) vs (${expectedPoint.x}, ${expectedPoint.y}, ${expectedPoint.z})`,
        );
        // At the displaced Lagrangian surface point, height and analytical normal agree with Eulerian `at`.
        const euler = prepared.value.at(expectedPoint.x, expectedPoint.z, t);
        assert.ok(
          Math.abs(py - euler.height) <= 1e-4,
          `height mismatch: ${py} vs ${euler.height}`,
        );
        const nx: number = norm.getX(i);
        const ny: number = norm.getY(i);
        const nz: number = norm.getZ(i);
        assert.ok(
          Math.hypot(nx - euler.normal.x, ny - euler.normal.y, nz - euler.normal.z) <= 1e-4,
          `normal mismatch: (${nx}, ${ny}, ${nz}) vs (${euler.normal.x}, ${euler.normal.y}, ${euler.normal.z})`,
        );
      }
    }
  });
});
