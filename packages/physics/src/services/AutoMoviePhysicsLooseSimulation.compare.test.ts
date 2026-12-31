import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsLooseSimulation } from "./AutoMoviePhysicsLooseSimulation";

type IInstant = AutoMoviePhysicsLooseSimulation.IInstant;

describe("The instants of two movements", (): void => {
  const { compare } = AutoMoviePhysicsLooseSimulation;
  const at = (name: string, ...seconds: readonly number[]): IInstant[] => seconds.map((second) => ({ name, second }));
  const later = (instants: readonly IInstant[], seconds: number): IInstant[] => instants.map((one) => ({ ...one, second: one.second + seconds }));

  test("restores instant comparisons after editing and undoing timestamps", (): void => {
    const before = [
      { name: "cord-a", second: 0.25 },
      { name: "sheet-b", second: 0.75 },
    ];
    const after = [
      { name: "sheet-b", second: 0.75 },
      { name: "cord-a", second: 0.25 },
    ];
    const initial = compare({ before, after });
    assert.deepEqual(initial, []);
    for (const next of [0.25 + 2e-9, 0.25]) {
      after[1] = { name: "cord-a", second: next };
      const measured = compare({ before, after });
      const fresh = compare({ before: structuredClone(before), after: structuredClone(after) });
      assert.deepEqual(measured, fresh);
      if (next === 0.25) assert.deepEqual(measured, initial);
      else assert.equal(measured.length, 1);
    }
  });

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

  test("the order in which they are given says nothing", (): void => {
    const [a, b] = [at("a", 3, 1), at("b", 2)];
    assert.deepEqual(compare({ before: [...a, ...b], after: [...b, ...at("a", 1, 3)] }), []);
  });

  test("the bounces of a ball are read the same way", (): void => {
    // Flight tests the two arrivals after a drop of 1.22625 m with restitution 0.5.
    // Here the timestamp comparison has to keep the order of both arrivals.
    const bounces = at("ball on floor", 0.5, 1);
    assert.deepEqual(compare({ before: bounces, after: later(bounces, 0.5e-9) }), []);
    const after = later(bounces, 2e-9);
    assert.deepEqual(compare({ before: bounces, after }), bounces.map(({ name, second }, order) => ({
      name, order, before: second, after: after[order].second,
    })));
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
