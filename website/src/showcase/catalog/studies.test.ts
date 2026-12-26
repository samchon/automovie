import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { declare } from "../runtime/declare";
import { subjects } from "../subjects";
import { manifest } from "./manifest";
import { studies } from "./studies";

describe("Motion studies", (): void => {
  test("retains the catalogue and the cumulative review sets", (): void => {
    assert.equal(manifest.length, 166);
    assert.equal(new Set(manifest.map(({ id }) => id)).size, manifest.length);
    assert.deepEqual(
      manifest.filter(({ wave }) => wave === 5).map(({ id }) => id),
      ["idle-quiet-stand", "gait-walk-normal", "diag-spring-settle", "everyday-pour-drink", "social-handshake"],
    );
    const targets: Record<string, readonly number[]> = {
      Everyday: [3, 17, 18],
      "Idle and diagnostics": [5, 11, 14],
      Emotion: [6, 19, 20],
      Social: [1, 11, 16],
      Props: [3, 13, 18],
      Transitions: [5, 5, 14],
      Gait: [5, 5, 14],
      Work: [0, 9, 16],
      Performance: [1, 7, 16],
      Sport: [3, 3, 20],
    };
    for (const [group, totals] of Object.entries(targets))
      assert.deepEqual(
        [32, 100, 166].map((limit) =>
          manifest.filter((entry) => entry.group === group && entry.wave <= limit).length,
        ),
        totals, group,
      );
  });

  test("loads each registered recipe independently and preserves its declarations across a worker boundary", async (): Promise<void> => {
    const catalogue = subjects(undefined);
    assert.deepEqual(Object.keys(catalogue), manifest.map(({ id }) => id));
    const factories = new Set<unknown>();
    for (const study of studies) {
      const { id, seed } = study;
      assert.equal(typeof catalogue[id]?.create, "function", id);
      const { recipe } = await study.load();
      assert.ok(!factories.has(recipe), id);
      factories.add(recipe);
      const scene = recipe(seed);
      const received = structuredClone(scene);
      assert.deepEqual(received, recipe(seed), id);
      assert.ok(received.statements.length > 0, id);
      assert.ok(received.events.length > 0, id);
      assert.ok(received.checks.length > 0, id);
      const events = received.events.map((event) => event.id);
      assert.equal(new Set(events).size, events.length, id);
      const { declarations, staging } = declare(id, received);
      for (const [index, actor] of received.actors.entries()) {
        const declaration = declarations[index];
        assert.equal(declaration?.type, "human", id);
        assert.equal(declaration.id, actor.id, id);
      }
      const bodies = staging.bodies.map((body) => body.id);
      assert.equal(new Set(bodies).size, bodies.length, id);
    }
    assert.deepEqual(studies.map(({ id }) => id), manifest.map(({ id }) => id));
  });
});
