import assert from "node:assert/strict";
import { test } from "vitest";

import { declareArchetype } from "./declareArchetype.ts";

test("the benchmark uses the two-layer part API from the package root with composed mug measurements", async () => {
  // Load inside the case so a broken barrel has its own verdict.
  const archetypes = await import("@automovie/archetypes");
  for (const kg of [undefined, 0.33, undefined]) {
    const model = declareArchetype(archetypes, "Drinkware", "mug", {
      part: kg === undefined ? { kind: "mug" } : { kind: "mug", kg },
      seed: 113,
    });
    assert.equal(model.type, "part-model");
    assert.equal(model.id, "mug");
    assert.equal(model.root.seed, 113);
    const part = model.root.part;
    assert.ok(part.type === "assembly");
    assert.equal(part.totalKg, kg ?? 0.31);
  }
});

test("uses the two-layer part API", (): void => {
  const parted: unknown[] = [];
  const created: unknown[] = [];
  const fake = {
    AutoMovieArchetypePart: {
      use: (part: unknown, options?: { readonly seed: number }) => ({
        part,
        ...options,
      }),
      model: (id: string, root: unknown) => ({ type: "part-model", id, root }),
    },
    AutoMovieArchetypeBox: {
      create: (...args: unknown[]) => {
        created.push(args);
        return { type: "model", id: "legacy" };
      },
      part: (params: Readonly<Record<string, unknown>>) => {
        parted.push(params);
        return { type: "assembly", params };
      },
    },
  };
  const declared = declareArchetype(fake, "Box", "carton", {
    part: { width: 0.5 },
    seed: 7,
  });
  assert.deepEqual(declared, {
    type: "part-model",
    id: "carton",
    root: { part: { type: "assembly", params: { width: 0.5 } }, seed: 7 },
  });
  assert.deepEqual(parted, [{ width: 0.5 }]);
  assert.deepEqual(created, []);
});

test("rejects a revision without the two-layer part API", (): void => {
  let created = 0;
  const legacy = {
    AutoMovieArchetypeBall: {
      create: () => {
        ++created;
        return { type: "model", id: "ball" };
      },
    },
  };
  assert.throws(
    () => declareArchetype(legacy, "Ball", "ball", { part: { diameter: 0.22 } }),
    /declares no Ball\./u,
  );
  assert.equal(created, 0);
});

test("throws naming the missing family when no part exists", (): void => {
  assert.throws(
    () => declareArchetype({}, "Missing", "m", { part: {} }),
    /declares no Missing\./u,
  );
});
