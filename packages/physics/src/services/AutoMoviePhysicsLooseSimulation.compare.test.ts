import type { IAutoMovieStagedCurve, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsFlight } from "./AutoMoviePhysicsFlight";
import { AutoMoviePhysicsLooseSimulation } from "./AutoMoviePhysicsLooseSimulation";

type IInstant = AutoMoviePhysicsLooseSimulation.IInstant;

describe("The instants of two movements", (): void => {
  const { compare } = AutoMoviePhysicsLooseSimulation;
  const at = (name: string, ...seconds: readonly number[]): IInstant[] => seconds.map((second) => ({ name, second }));
  const later = (instants: readonly IInstant[], seconds: number): IInstant[] => instants.map((one) => ({ ...one, second: one.second + seconds }));

  test("one that moved by 2 ns is told, and one by 0.5 ns is not, whichever way", (): void => {
    for (const second of [0, 0.4, 30])
      for (const way of [1, -1]) {
        const before = at("blow", second);
        assert.deepEqual(compare({ before, after: later(before, way * 0.5e-9) }), []);
        const after = later(before, way * 2e-9);
        assert.deepEqual(compare({ before, after }), [{ name: "blow", order: 0, before: second, after: after[0].second }]);
      }
  });

  test("one that only one movement has is told", (): void => {
    const [one, two] = [at("wheel on kerb", 1), at("wheel on kerb", 1, 2)];
    assert.deepEqual(compare({ before: one, after: two }), [{ name: "wheel on kerb", order: 1, before: null, after: 2 }]);
    assert.deepEqual(compare({ before: two, after: one }), [{ name: "wheel on kerb", order: 1, before: 2, after: null }]);
    assert.equal(compare({ before: at("left", 1), after: at("right", 1) }).length, 2);
  });

  test("the order in which they are given says nothing, and a second that is no number is told", (): void => {
    const [a, b] = [at("a", 3, 1), at("b", 2)];
    assert.deepEqual(compare({ before: [...a, ...b], after: [...b, ...at("a", 1, 3)] }), []);
    assert.equal(compare({ before: at("a", NaN), after: at("a", NaN) }).length, 1);
  });

  test("the bounces of a ball are read the same way", (): void => {
    const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const still = { x: 0, y: 0, z: 0, w: 1 };
    const kept = (kind: "place" | "attitude", values: readonly number[]): IAutoMovieStagedCurve => ({
      kind, width: values.length as 3 | 4, times: Float64Array.of(0, 2), coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])),
    });
    const flight = AutoMoviePhysicsFlight.fly({
      body: {
        body: 0, mass: 1, shape: [{ second: 0, centre: zero, inertia: Float64Array.of(1, 1, 1, 0, 0, 0), inner: zero }],
        solids: [{ kind: "sphere", id: "ball", material: "rubber", radius: 0.1, transform: { position: zero, rotation: still } }],
      },
      gravity: { x: 0, y: -9.81, z: 0 }, tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: { start: 0, end: 1.2 },
      start: { place: { x: 0, y: 1.32625, z: 0 }, attitude: still, velocity: zero, turning: zero }, wishes: [], outside: null,
      solids: [{
        body: 1, link: 0, keeps: true, rolling: 0, resists: null, response: { friction: 0, restitution: 0.5, stated: true, compliance: null },
        solid: { kind: "box", id: "floor", material: "stone", halfExtents: { x: 5, y: 0.5, z: 5 }, transform: { position: { x: 0, y: -0.5, z: 0 }, rotation: still } },
        place: kept("place", [0, 0, 0]), attitude: kept("attitude", [0, 0, 0, 1]),
      }],
    });
    const bounces: readonly IInstant[] = flight.value.touches.map(({ second }) => ({ name: "ball on floor", second }));
    assert.ok(bounces.length >= 2);
    assert.deepEqual(compare({ before: bounces, after: later(bounces, 0.5e-9) }), []);
    assert.equal(compare({ before: bounces, after: later(bounces, 2e-9) }).length, bounces.length);
  });

  test("applies the film-second threshold across unrelated parts and time magnitudes", (): void => {
    for (const scale of [1e-4, 1, 1e3]) {
      const before: readonly IInstant[] = [
        ...at("cord-a", 0.25 * scale, 1.5 * scale),
        ...at("sheet-b", 0.75 * scale),
        ...at("rigid-c", 2.0 * scale),
      ];
      const within: readonly IInstant[] = [
        ...at("rigid-c", 2.0 * scale + 0.4e-9),
        ...at("cord-a", 1.5 * scale - 0.4e-9, 0.25 * scale + 0.4e-9),
        ...at("sheet-b", 0.75 * scale),
      ];
      assert.deepEqual(compare({ before, after: within }), []);
      const shifted: readonly IInstant[] = [
        ...at("cord-a", 0.25 * scale, 1.5 * scale + 2e-9),
        ...at("sheet-b", 0.75 * scale),
        ...at("rigid-c", 2.0 * scale),
      ];
      const diff = compare({ before, after: shifted });
      assert.equal(diff.length, 1);
      assert.equal(diff[0]?.name, "cord-a");
      assert.equal(diff[0]?.order, 1);
    }
  });
});
