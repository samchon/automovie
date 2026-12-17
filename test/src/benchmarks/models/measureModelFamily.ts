import type { AutoMovieArchetype } from "@automovie/archetypes";
import assert from "node:assert/strict";

/**
 * Measure model and site requests independently of correctness probes.
 * Recreating a whole model and reusing a resident model are different
 * baselines. Resident model reads include detached publication. Eviction
 * alternates two structural branches at the same seed, starting with the
 * other branch already accepted. Each sample charges one completed edit.
 */
export function measureModelFamily<P, A extends string, D extends string>(
  subject: string,
  fixture: P,
  replacement: P,
  site: A,
  create: (params: P, seed?: number) => AutoMovieArchetype.IConstruction<A, D>,
  prepare: () => AutoMovieArchetype.IReader<P, A, D>,
): void {
  const fixed: AutoMovieArchetype.IConstruction<A, D> = create(fixture, 0);
  assert.ok(fixed.success);
  const retained: AutoMovieArchetype.IView<A, D> = prepare().edit(fixture, 0);
  assert.ok(retained.read({ type: "site", id: site }).success);
  const resident: AutoMovieArchetype.IView<A, D> = prepare().edit(fixture, 0);
  assert.ok(resident.read({ type: "model" }).success);
  const part: string = fixed.value.parts[0]!.id;
  const selected: AutoMovieArchetype.IView<A, D> = prepare().edit(fixture, 0);
  assert.deepEqual(selected.read({ type: "partMass", part }), {
    success: true,
    value: fixed.value.masses[part],
  });
  assert.deepEqual(selected.read({ type: "centerOfMass" }), {
    success: true,
    value: fixed.value.properties.centerOfMass,
  });
  const evicting: AutoMovieArchetype.IReader<P, A, D> = prepare();
  assert.ok(evicting.edit(replacement, 0).read({ type: "model" }).success);
  const varying: AutoMovieArchetype.IReader<P, A, D> = prepare();
  const alternating: AutoMovieArchetype.IReader<P, A, D> = prepare();
  const tasks: Record<string, (seed: number) => unknown> = {
    prepare,
    capture: (): unknown => prepare().edit(fixture, 0),
    directModel: (): unknown => create(fixture, 0),
    firstModel: (): unknown =>
      prepare().edit(fixture, 0).read({ type: "model" }),
    residentViewModel: (): unknown => resident.read({ type: "model" }),
    directPartMass: (): unknown => create(fixture, 0).value!.masses[part],
    firstPartMass: (): unknown =>
      prepare().edit(fixture, 0).read({ type: "partMass", part }),
    selectedPartMass: (): unknown => selected.read({ type: "partMass", part }),
    publishedPartMass: (): unknown => resident.read({ type: "partMass", part }),
    directCentre: (): unknown => create(fixture, 0).value!.properties.centerOfMass,
    firstCentre: (): unknown =>
      prepare().edit(fixture, 0).read({ type: "centerOfMass" }),
    selectedCentre: (): unknown => selected.read({ type: "centerOfMass" }),
    publishedCentre: (): unknown => resident.read({ type: "centerOfMass" }),
    evictingDirect: (index: number): unknown =>
      create(index % 2 ? replacement : fixture, 0),
    evictingView: (index: number): unknown =>
      evicting.edit(index % 2 ? replacement : fixture, 0).read({
        type: "model",
      }),
    directSite: (): unknown => create(fixture, 0).value!.siteResult(site),
    firstSite: (): unknown =>
      prepare().edit(fixture, 0).read({ type: "site", id: site }),
    residentModelSite: (): unknown => fixed.value.siteResult(site),
    residentViewSite: (): unknown => retained.read({ type: "site", id: site }),
    variedDirect: (seed: number): unknown => create(fixture, seed),
    variedView: (seed: number): unknown =>
      varying.edit(fixture, seed).read({ type: "model" }),
    alternatingDirect: (seed: number): unknown =>
      create(seed % 2 ? replacement : fixture, seed),
    alternatingView: (seed: number): unknown =>
      alternating.edit(seed % 2 ? replacement : fixture, seed).read({
        type: "model",
      }),
  };
  let sink: unknown;
  const samples: Record<string, number[]> = {};
  const count: number = 32;
  const names: string[] = Object.keys(tasks);
  for (let batch: number = -3; batch < 9; ++batch) {
    for (const name of batch % 2 ? names : names.slice().reverse()) {
      const task: (seed: number) => unknown = tasks[name]!;
      const start: number = performance.now();
      for (let seed: number = 0; seed < count; ++seed) sink = task(seed);
      const elapsed: number = performance.now() - start;
      if (batch >= 0) (samples[name] ??= []).push(1000 * elapsed / count);
    }
  }
  assert.ok(sink);
  const memory: number[] = [];
  const replaced: number[] = [];
  if (global.gc !== undefined) {
    for (let batch: number = 0; batch < 5; ++batch) {
      global.gc();
      const before: number = process.memoryUsage().heapUsed;
      const live: AutoMovieArchetype.IReader<P, A, D>[] = [];
      for (let seed: number = 0; seed < count; ++seed) {
        const reader: AutoMovieArchetype.IReader<P, A, D> = prepare();
        assert.ok(reader.edit(fixture, seed).read({ type: "model" }).success);
        live.push(reader);
      }
      global.gc();
      memory.push((process.memoryUsage().heapUsed - before) / count);
      // Return to the same input before comparing live memory. Holding the
      // old view would measure caller-owned history alongside the reader.
      for (const [seed, reader] of live.entries()) {
        assert.ok(
          reader.edit(replacement, seed).read({ type: "model" }).success,
        );
        assert.ok(reader.edit(fixture, seed).read({ type: "model" }).success);
      }
      global.gc();
      replaced.push((process.memoryUsage().heapUsed - before) / count);
      for (const [seed, reader] of live.entries())
        assert.ok(reader.edit(fixture, seed).read({ type: "site", id: site }).success);
    }
  }
  console.log(
    JSON.stringify({
      subject,
      count,
      microseconds: samples,
      retainedBytesPerReader: memory,
      afterEvictionBytesPerReader: replaced,
      processPeakKiB: process.resourceUsage().maxRSS,
    }),
  );
}
