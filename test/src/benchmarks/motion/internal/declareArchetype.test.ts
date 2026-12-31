import assert from "node:assert/strict";
import { test } from "vitest";

import { declareArchetype } from "./declareArchetype.ts";

test("uses the two-layer part API when available, ignoring legacy create", (): void => {
  const created: unknown[] = [];
  const parted: unknown[] = [];
  const fake = {
    AutoMovieArchetypePart: {
      use: (part: unknown, options?: { readonly seed: number }) => ({
        part,
        ...options,
      }),
      model: (id: string, root: unknown) => ({ type: "part-model", id, root }),
    },
    AutoMovieArchetypeBox: {
      part: (params: Readonly<Record<string, unknown>>) => {
        parted.push(params);
        return { type: "assembly", params };
      },
      create: (params: Readonly<Record<string, unknown>>, seed?: number) => {
        created.push({ params, seed });
        return { type: "model", id: "legacy" };
      },
    },
  };
  const declared = declareArchetype(fake, "Box", "carton", {
    create: { id: "carton", width: 0.4 },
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

test("falls back to legacy create for historically pinned revisions without part API", (): void => {
  const calls: { params: Readonly<Record<string, unknown>>; seed: number | undefined }[] = [];
  const legacy = {
    AutoMovieArchetypeBall: {
      create: (params: Readonly<Record<string, unknown>>, seed?: number) => {
        calls.push({ params, seed });
        return { type: "model", id: String(params["id"] ?? "ball") };
      },
    },
  };
  assert.deepEqual(
    declareArchetype(legacy, "Ball", "ball", {
      create: { id: "ball", diameter: 0.22 },
      part: { diameter: 0.22 },
    }),
    { type: "model", id: "ball" },
  );
  assert.deepEqual(
    declareArchetype(legacy, "Ball", "ball", {
      create: { id: "ball", diameter: 0.22 },
      part: { diameter: 0.22 },
      seed: 3,
    }),
    { type: "model", id: "ball" },
  );
  assert.deepEqual(calls, [
    { params: { id: "ball", diameter: 0.22 }, seed: undefined },
    { params: { id: "ball", diameter: 0.22 }, seed: 3 },
  ]);
});

test("throws naming the missing family when neither part nor create exists", (): void => {
  assert.throws(
    () => declareArchetype({}, "Missing", "m", { create: {}, part: {} }),
    /declares no Missing\./u,
  );
});
