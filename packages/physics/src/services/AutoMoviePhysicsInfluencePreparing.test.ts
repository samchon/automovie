import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsInfluencePreparing } from "./AutoMoviePhysicsInfluencePreparing";

describe("Forces as a function of the state", (): void => {
  const still = { x: 0, y: 0, z: 0, w: 1 }, zero = { x: 0, y: 0, z: 0 };
  const interval = { start: 0, end: 4 };
  const curve = (kind: IAutoMovieStagedCurve["kind"], values: readonly number[]): IAutoMovieStagedCurve => ({
    kind, width: values.length as 1 | 3 | 4, times: Float64Array.of(0, 4), coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])),
  });
  const world: AutoMoviePhysicsInfluencePreparing.IFrame = { type: "moves", move: { place: curve("place", [0, 0, 0]), attitude: curve("attitude", [0, 0, 0, 1]) } };
  const base = { statement: 0, during: interval, size: null };
  const force = (mass: number, law: AutoMoviePhysicsInfluencePreparing.ILaw, height: number): Float64Array => {
    const reader = AutoMoviePhysicsInfluencePreparing.prepare({
      gravity: { x: 0, y: -9.81, z: 0 }, interval, laws: [law],
      body: { body: 0, links: [{
        mass, centre: zero, flow: null, moves: null,
        solids: [{ kind: "box", id: "cube", material: "wood", halfExtents: { x: 0.5, y: 0.5, z: 0.5 }, transform: { position: zero, rotation: still } }],
      }] },
    });
    assert.ok(reader.success);
    const out = new Float64Array(6);
    reader.value.read(1, Float64Array.of(0, height, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0), out);
    return out;
  };

  test("a cube in water is lifted by the weight of what it displaces", (): void => {
    const water: AutoMoviePhysicsInfluencePreparing.ILaw = { ...base, type: "fluid", on: [0], surface: world, bounded: true, density: 1000, viscosity: 0.001, flow: zero };
    for (const [height, share] of [[0, 0.5], [-0.25, 0.75], [-3, 1], [2, 0]] as const)
      assert.ok(Math.abs((force(300, water, height)[1] ?? 0) - 9810 * share) < 1e-6);
  });

  test("a field pulls each weight alike", (): void => {
    const field: AutoMoviePhysicsInfluencePreparing.ILaw = { ...base, type: "field", on: [0], in: world, even: { x: 2, y: 0, z: 0 }, central: 0 };
    for (const mass of [0.5, 700]) assert.ok(Math.abs((force(mass, field, 0)[0] ?? 0) - 2 * mass) < 1e-9);
  });

  test("a cord pulls only when it is too long", (): void => {
    const tie = (length: number): AutoMoviePhysicsInfluencePreparing.ILaw => ({
      ...base, type: "tie", a: { type: "moves", move: { place: curve("place", [0, 3, 0]), attitude: curve("attitude", [0, 0, 0, 1]) } }, over: [],
      b: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } }, length: curve("scalar", [length]), stretch: 500, damping: 0, breaks: null,
    });
    assert.ok(Math.abs((force(1, tie(2.5), 0)[1] ?? 0) - 100) < 1e-9);
    assert.equal(force(1, tie(3.5), 0)[1], 0);
  });
});
