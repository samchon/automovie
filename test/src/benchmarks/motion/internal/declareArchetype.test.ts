import assert from "node:assert/strict";
import { test } from "vitest";

import { declareArchetype } from "./declareArchetype.ts";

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
