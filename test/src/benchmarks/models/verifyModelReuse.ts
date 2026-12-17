import type { AutoMovieArchetype } from "@automovie/archetypes";
import assert from "node:assert/strict";

import type { IModelTrial } from "./IModelTrial";
import { compareModelTrials } from "./compareModelTrials";
import { modelTrial } from "./modelTrial";

/** Replace one accepted edit at a fixed seed and reissue it on the same reader. */
export function verifyModelReuse<P, A extends string, D extends string>(
  revision: string,
  fixture: P,
  replacement: P,
  create: (params: P, seed?: number) => AutoMovieArchetype.IConstruction<A, D>,
  prepare: () => AutoMovieArchetype.IReader<P, A, D>,
): void {
  type Model = AutoMovieArchetype.IConstruction<A, D>;
  const seed: number = 0;
  const expected: Model = create(fixture, seed);
  const other: Model = create(replacement, seed);
  assert.ok(expected.success && other.success);
  assert.notDeepEqual(expected.value.parts, other.value.parts);
  const reader: AutoMovieArchetype.IReader<P, A, D> = prepare();
  const view: AutoMovieArchetype.IView<A, D> = reader.edit(fixture, seed);
  const initial: Model = view.read({ type: "model" });
  assert.ok(initial.success);
  assert.deepEqual(initial, expected);
  const input: { fixture: P; replacement: P; seed: number } = {
    fixture,
    replacement,
    seed,
  };
  const cold: IModelTrial = modelTrial(
    revision,
    input,
    expected.value,
    expected.warnings,
  );
  const original: typeof initial.value = initial.value;
  function check(result: Model, cache: "retained" | "evicted"): IModelTrial {
    const label: string = JSON.stringify({ ...input, cache });
    assert.ok(result.success, label);
    assert.notEqual(result.value.parts, original.parts, label);
    assert.deepEqual(result, expected, label);
    const actual: IModelTrial = modelTrial(
      revision,
      input,
      result.value,
      result.warnings,
      cache,
    );
    // Compare all output witnesses to the independent direct construction.
    // The cache state alone must disqualify a timing comparison.
    assert.deepEqual(compareModelTrials(cold, actual), ["cache"], label);
    return actual;
  }
  const retained: IModelTrial = check(view.read({ type: "model" }), "retained");
  assert.deepEqual(
    reader.edit(replacement, seed).read({ type: "model" }),
    other,
  );
  const evicted: IModelTrial = check(
    reader.edit(fixture, seed).read({ type: "model" }),
    "evicted",
  );
  assert.deepEqual(compareModelTrials(retained, evicted), ["cache"]);
  // Publishing a new copy must leave the caller's earlier publication alone.
  const transform: typeof original.parts[number]["transform"] = original.parts[0]!.transform;
  if (transform !== null) transform.translation.x += 1;
  const repeated: IModelTrial = check(view.read({ type: "model" }), "retained");
  assert.deepEqual(compareModelTrials(retained, repeated), []);
  console.log(JSON.stringify({ retained, evicted }));
}
