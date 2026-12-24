import type {
  IAutoMovieResolvedRig,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSurface,
} from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { prepareStagedWaves } from "./prepareStagedWaves";

/** The positions of a shape are single precision numbers of a few metres. */
const EPSILON: number = 1e-6;

function tank(): IAutoMovieResolvedRig {
  const admitted: ReturnType<typeof AutoMovieKinematicsRigAdmission.admit> =
    AutoMovieKinematicsRigAdmission.admit({
      rig: {
        type: "rig",
        id: "tank",
        location: { file: "rigs.ts", line: 1, column: 1 },
        links: [{ id: "tank", mass: null, solids: [] }],
        joints: [],
      },
    });
  assert.ok(admitted.success);
  return admitted.value;
}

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
    const draw = prepareStagedWaves({ object }, tank(), new THREE.Matrix4())(motion(surface()), 0);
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
    const bind = prepareStagedWaves({ object }, tank(), new THREE.Matrix4());
    bind(motion(surface()), 0)!(0);
    assert.equal(bind(motion(), 0), null);
    assert.equal(bind(motion(surface()), 1), null);
    for (const { y } of cornersOf(water)) assert.ok([0, 1].some((at) => Math.abs(y - at) <= EPSILON));
  });

  test("tells waves that no part shows and those that it cannot resolve", () => {
    const { object } = pool();
    const bind = prepareStagedWaves({ object }, tank(), new THREE.Matrix4());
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
});
