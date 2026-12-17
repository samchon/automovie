import type { AutoMovieArchetype } from "@automovie/archetypes";
import assert from "node:assert/strict";

import type { IModelTrial } from "./IModelTrial";
import { compareModelTrials } from "./compareModelTrials";
import { modelTrial } from "./modelTrial";
import { verifyModelReuse } from "./verifyModelReuse";
import { verifyModelTrials } from "./verifyModelTrials";

/**
 * Alternate independent scopes, extremes and rejected edits before timing.
 * Equality includes ordered findings and provenance that model serialization
 * omits. The first assertion identifies the input and divergent stage.
 */
export function qualifyModelFamily<P, A extends string, D extends string>(
  revision: string,
  inputs: readonly [P, P, ...P[]],
  invalid: readonly P[],
  site: A,
  create: (params: P, seed?: number) => AutoMovieArchetype.IConstruction<A, D>,
  prepare: () => AutoMovieArchetype.IReader<P, A, D>,
): void {
  type Reader = AutoMovieArchetype.IReader<P, A, D>;
  type View = AutoMovieArchetype.IView<A, D>;
  type Model = AutoMovieArchetype.IConstruction<A, D>;
  verifyModelReuse(revision, inputs[0], inputs[1], create, prepare);
  const readers: readonly [Reader, Reader] = [prepare(), prepare()];
  let accepted: number = 0;
  let refused: number = 0;
  for (let seed: number = 0; seed < 32; ++seed) {
    const reader: Reader = readers[seed % 2]!;
    const old: View = reader.edit(inputs[0]!, seed);
    for (const input of invalid) {
      const direct: Model = create(input, seed);
      const rejected: View = reader.edit(input, seed);
      assert.ok(!direct.success, JSON.stringify({ input, seed }));
      assert.deepEqual(rejected.read({ type: "model" }), direct);
      assert.deepEqual(rejected.read({ type: "site", id: site }), direct);
      ++refused;
    }
    for (const input of inputs) {
      const label: string = JSON.stringify({ input, seed });
      const direct: Model = create(input, seed);
      assert.ok(direct.success, label);
      const view: View = reader.edit(input, seed);
      const projected: ReturnType<typeof direct.value.siteResult> = view.read({
        type: "site",
        id: site,
      });
      assert.deepEqual(
        projected,
        direct.value.siteResult(site),
        `${label} site`,
      );
      const part: string = direct.value.parts[seed %
        direct.value.parts.length]!.id;
      assert.deepEqual(
        view.read({ type: "partMass", part }),
        { success: true, value: direct.value.masses[part] },
        `${label} selected mass of ${part}`,
      );
      assert.deepEqual(
        view.read({ type: "centerOfMass" }),
        { success: true, value: direct.value.properties.centerOfMass },
        `${label} centre`,
      );
      const planned: Model = view.read({ type: "model" });
      assert.ok(planned.success, label);
      assert.deepEqual(planned, direct, `${label} model`);
      assert.deepEqual(
        planned.value.provenance,
        direct.value.provenance,
        `${label} draw`,
      );
      assert.deepEqual(
        planned.value.dimensions,
        direct.value.dimensions,
        `${label} dimensions`,
      );
      assert.deepEqual(
        planned.value.record,
        direct.value.record,
        `${label} record`,
      );
      assert.deepEqual(
        planned.value.convexCells,
        direct.value.convexCells,
        `${label} cells`,
      );
      assert.deepEqual(
        planned.value.spans,
        direct.value.spans,
        `${label} spans`,
      );
      assert.deepEqual(
        planned.value.masses,
        direct.value.masses,
        `${label} masses`,
      );
      assert.deepEqual(
        planned.value.properties,
        direct.value.properties,
        `${label} inertia`,
      );
      assert.deepEqual(
        planned.value.shapes(),
        direct.value.shapes(),
        `${label} colliders`,
      );
      assert.notEqual(planned.value.parts, direct.value.parts);
      if (seed === 0) {
        // Compare two genuinely cold requests. The retained edit above
        // establishes numerical parity separately from this timing gate.
        const fresh: Model = prepare().edit(input, seed).read({
          type: "model",
        });
        assert.ok(fresh.success);
        assert.deepEqual(fresh, direct, label);
        const baseline: IModelTrial = modelTrial(
          revision,
          { input, seed },
          direct.value,
          direct.warnings,
        );
        const candidate: IModelTrial = modelTrial(
          revision,
          { input, seed },
          fresh.value,
          fresh.warnings,
        );
        verifyModelTrials(baseline);
        assert.deepEqual(compareModelTrials(baseline, candidate), [], label);
        console.log(JSON.stringify({ baseline, candidate: candidate.output }));
      }
      const first: NonNullable<typeof planned.value.parts[number]["transform"]> | null =
        planned.value.parts[0]!.transform;
      if (first !== null) first.translation.x += 1;
      assert.deepEqual(
        view.read({ type: "model" }),
        direct,
        `${label} isolation`,
      );
      ++accepted;
    }
    assert.deepEqual(old.read({ type: "model" }), create(inputs[0]!, seed));
  }
  console.log(
    JSON.stringify({ site, accepted, refused, readers: readers.length }),
  );
}
