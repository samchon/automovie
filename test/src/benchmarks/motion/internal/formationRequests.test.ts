import * as archetypes from "@automovie/archetypes";
import * as compiler from "@automovie/compiler";
import * as geometry from "@automovie/geometry";
import * as render from "@automovie/render";
import assert from "node:assert/strict";
import * as three from "three";
import * as attributes from "three/src/renderers/webgl/WebGLAttributes.js";
import { test } from "vitest";

import type { IMotionRow } from "../IMotionRow.ts";
import { formations } from "../workloads/formations.ts";
import { compareRows } from "./compareRows.ts";
import { declareArchetype } from "./declareArchetype.ts";
import { formationDelivery } from "./formationDelivery.ts";
import { formationInput } from "./formationInput.ts";
import { isInstancedMesh } from "./isInstancedMesh.ts";
import { runInput } from "./runInput.ts";

const source = { archetypes, compiler, geometry, render, three, attributes };

test.each([12, 24])("compiles one scene for %i repeated requests and replaces an edited source", (count) => {
  const id = "crowd-proxy";
  const box = (width: number) => declareArchetype(archetypes, "Box", id, {
    seed: 27,
    part: { width, height: 0.3, depth: 0.3, kg: 0.6 },
  });
  const events: string[] = [];
  let scenes = 0;
  const session = new compiler.AutoMovieCompiler({ observe(event) {
    if (event.name === "model.scene" && event.type === "service") ++scenes;
    // Count surface realization independently of the painted product.
    if (event.name === "partModel.surface" && event.type === "execute") ++scenes;
    if ((event.name === "model.product" || event.name === "partModel.appearance") &&
        (event.type === "execute" || event.type === "reuse"))
      events.push(event.type);
  } });
  const fresh = new compiler.AutoMovieCompiler({ capacity: 0 });
  const declaration = box(0.4);
  const source = declaration.type === "part-model"
    ? { target: "part-model" as const, id }
    : id;
  const read = (owner: compiler.AutoMovieCompiler) => owner.model.product(source, { type: "scene" });
  try {
    for (const owner of [session, fresh]) assert.ok(owner.add(declaration).success);
    const original = read(fresh);
    assert.ok(original.success);
    assert.deepEqual(read(session), original);
    assert.deepEqual(events, ["execute"]);
    assert.equal(scenes, 1);
    events.length = 0;
    for (let i = 0; i < count; ++i) assert.deepEqual(read(session), original);
    assert.deepEqual(events, new Array<string>(count).fill("reuse"));
    assert.equal(scenes, 1);
    for (const owner of [session, fresh]) assert.ok(owner.update(box(0.5)).success);
    events.length = 0;
    const changed = read(fresh);
    assert.ok(changed.success);
    assert.notDeepEqual(changed.value, original.value);
    assert.deepEqual(read(session), changed);
    assert.deepEqual(read(session), changed);
    assert.deepEqual(events, ["execute", "reuse"]);
    assert.equal(scenes, 2);
  } finally {
    session.close();
    fresh.close();
  }
});

test.each([12, 24, 100, 200])("delivers the same single edit at %i slots with no repeated matrix writes", (count) => {
  const { design, models, slotMotions } = formationInput(source, count, "turn", 27);
  design.lod = [
    { tier: "near", model: design.model, minimumPixels: 5, deadband: 0 },
    { tier: "far", model: design.model, minimumPixels: 0, deadband: 0 },
  ];
  const population = geometry.AutoMovieGeometryPopulationRuntime.materializeCompiledPopulation({
    population: design, models,
  });
  assert.equal(population.count, count);
  assert.equal(population.layout.kind, "grid");
  assert.equal(population.prototypes.length, 1);
  assert.equal(population.chunks.length, 1);
  assert.equal(population.heroes.length, 0);
  const prepared = render.AutoMovieRenderPopulation.preparePopulation({
    population, slotMotions,
    models: new Map(population.prototypes.flatMap(({ lod }) =>
      lod.map(({ runtimeModel, model }) => [runtimeModel, models.get(model)!] as const))),
  });
  const runtime = prepared.value;
  const meshes = runtime.object.children.filter(isInstancedMesh);
  const host = formationDelivery(attributes.WebGLAttributes, meshes);
  const camera = new three.PerspectiveCamera(50, 16 / 9, 0.1, 200);
  camera.position.set(0, 30, 50);
  camera.lookAt(0, 0, 0);
  const buffers = [...new Set(meshes.map((mesh) => mesh.instanceMatrix))];
  const target = Math.floor(count / 2);
  const member = meshes.find((mesh) => mesh.userData.automovieSlots.includes(target));
  try {
    assert.ok(prepared.success);
    assert.ok(member);
    assert.equal(meshes.length, 2);
    assert.equal(buffers.length, 1);
    const [near, far] = meshes;
    assert.ok(near && far);
    assert.ok(near.instanceColor);
    assert.equal(near.instanceColor, far.instanceColor);
    assert.ok(near.geometry.getAttribute("position"));
    assert.equal(near.geometry.index, far.geometry.index);
    assert.equal(near.geometry.getAttribute("position"), far.geometry.getAttribute("position"));
    const index: number = member.userData.automovieSlots.indexOf(target);
    const offset = 16 * index;
    const columns = Math.min(count, 20);
    const rest = target % columns - (columns - 1) / 2;
    const checkTurn = (time: 0.5 | 0.75): void => {
      // A half-turn about Z in one second. Only the zero cosine at 90°
      // incurs cancellation when expressed as 1 - 2 * sin²(angle / 2).
      const array = member.instanceMatrix.array;
      const sine = time === 0.5 ? 1 : Math.fround(Math.SQRT1_2);
      assert.equal(array[offset + 1], sine);
      assert.equal(array[offset + 4], -sine);
      for (const column of [0, 5]) {
        const actual = array[offset + column]!;
        if (time === 0.5) assert.ok(Math.abs(actual) <= 4 * Number.EPSILON);
        else assert.equal(actual, -sine);
      }
      assert.equal(array[offset + 10], 1);
      assert.equal(array[offset + 12], rest + time);
      assert.equal(array[offset + 14], Math.floor(target / columns));
    };
    assert.equal(buffers.reduce((sum, buffer) => sum + buffer.count, 0), count);
    runtime.update(camera, 1080, 0.5);
    assert.deepEqual(meshes.filter((mesh) => mesh.visible), [near]);
    host.submit();
    assert.equal(host.stats().bytes, count * 64);
    assert.equal(member.instanceMatrix.array[offset + 12], rest + 0.5);
    checkTurn(0.5);
    const original = host.snapshot();
    const draw = (time: 0.5 | 0.75, changed: boolean) => {
      const writes: number[] = [];
      const before = host.stats();
      const arrays = buffers.map((buffer) => buffer.array);
      const versions = buffers.map((buffer) => buffer.version);
      // Observe actual scalar stores even when no version is published.
      try {
        for (const buffer of buffers)
          buffer.array = new Proxy(buffer.array, {
            get: (array, key) => Reflect.get(array, key, array),
            set(array, key, value): boolean {
              assert.equal(buffer, member.instanceMatrix);
              writes.push(Number(key));
              return Reflect.set(array, key, value);
            },
          });
        runtime.update(camera, 1080, time);
      } finally {
        for (const [i, buffer] of buffers.entries()) buffer.array = arrays[i]!;
      }
      assert.deepEqual(writes, changed ? Array.from({ length: 16 }, (_, i) => offset + i) : []);
      for (const [i, buffer] of buffers.entries()) {
        const dirty: boolean = changed && buffer === member.instanceMatrix;
        assert.equal(buffer.version - versions[i]!, dirty ? 1 : 0);
        assert.deepEqual(buffer.updateRanges, dirty ? [{ start: offset, count: 16 }] : []);
      }
      host.submit();
      assert.equal(host.stats().calls - before.calls, changed ? 1 : 0);
      assert.equal(host.stats().bytes - before.bytes, changed ? 64 : 0);
      checkTurn(time);
      return host.snapshot();
    };
    assert.equal(draw(0.5, false), original);
    camera.zoom = 0.01;
    assert.equal(draw(0.5, false), original);
    assert.deepEqual(meshes.filter((mesh) => mesh.visible), [far]);
    camera.zoom = 1;
    assert.equal(draw(0.5, false), original);
    assert.deepEqual(meshes.filter((mesh) => mesh.visible), [near]);
    const moved = draw(0.75, true);
    assert.notEqual(moved, original);
    assert.equal(draw(0.75, false), moved);
    assert.equal(draw(0.5, true), original);
  } finally {
    runtime.dispose();
  }
  assert.equal(host.stats().retained, 0);
  assert.equal(host.stats().freed, buffers.length);
});

test.each([1, 2])("delivers the latest hidden edit once across %i full chunks", (chunks) => {
  const size = geometry.AutoMovieGeometryPopulationChunkSize;
  const count = chunks * size;
  const { design, models, slotMotions } = formationInput(source, count, "step", 27);
  const population = geometry.AutoMovieGeometryPopulationRuntime.materializeCompiledPopulation({
    population: design, models,
  });
  assert.equal(population.chunks.length, chunks);
  const prepared = render.AutoMovieRenderPopulation.preparePopulation({
    population, slotMotions,
    models: new Map(population.prototypes.flatMap(({ lod }) =>
      lod.map(({ runtimeModel, model }) => [runtimeModel, models.get(model)!] as const))),
  });
  const runtime = prepared.value;
  const meshes = runtime.object.children.filter(isInstancedMesh);
  const host = formationDelivery(attributes.WebGLAttributes, meshes);
  const camera = new three.PerspectiveCamera(50, 16 / 9, 0.1, 500);
  camera.position.set(0, 120, 240);
  const frame = (time: number, visible: boolean): void => {
    camera.lookAt(0, visible ? 0 : 120, visible ? 50 : 300);
    runtime.update(camera, 1080, time);
    assert.equal(runtime.stats.culled, visible ? 0 : count);
    host.submit();
  };
  try {
    assert.ok(prepared.success);
    assert.equal(meshes.length, chunks);
    frame(0, true);
    const initial = host.snapshot();
    const bytes = count * 64;
    assert.equal(host.stats().calls, chunks);
    assert.equal(host.stats().bytes, bytes);
    const target = count / 2;
    const originals = meshes.map(({ instanceMatrix }) => ({
      data: instanceMatrix.array.slice(), version: instanceMatrix.version,
    }));
    const edited = meshes.find((mesh) => mesh.userData.automovieSlots.includes(target));
    assert.ok(edited);
    // At twice the capacity the edit is at local index zero in chunk two.
    const index: number = edited.userData.automovieSlots.indexOf(target);
    assert.equal(index, target % size);
    for (const time of [0.75, 0.25, 0.25]) {
      frame(time, false);
      assert.equal(host.stats().calls, chunks);
      assert.deepEqual(edited.instanceMatrix.updateRanges, [{ start: index * 16, count: 16 }]);
    }
    frame(0.25, true);
    assert.equal(host.stats().calls, chunks + 1);
    assert.equal(host.stats().bytes, bytes + 64);
    for (const [i, mesh] of meshes.entries()) {
      const { data, version } = originals[i]!;
      if (mesh === edited) data[16 * index + 12] = target % 20 - 9.5 + 0.25;
      assert.equal(mesh.instanceMatrix.version - version, mesh === edited ? 2 : 0);
      assert.deepEqual(mesh.instanceMatrix.updateRanges, []);
      assert.deepEqual(mesh.instanceMatrix.array, data);
    }
    assert.notEqual(host.snapshot(), initial);
    frame(0, true);
    assert.equal(host.snapshot(), initial);
    assert.equal(host.stats().calls, chunks + 2);
    assert.equal(host.stats().bytes, bytes + 128);
  } finally {
    runtime.dispose();
  }
  assert.equal(host.stats().freed, chunks);
  assert.equal(host.stats().retained, 0);
});

test.each([
  { count: "1", variant: "turn" },
  { count: "12", variant: "turn" },
  { count: "12", variant: "step" },
  { count: "12", variant: "distinct" },
])("delivers the $variant population of $count from declaration through retirement", async (input) => {
  const rows: IMotionRow[] = [];
  await runInput(formations, source, { input, labels: [undefined] }, 27, undefined,
    (row) => rows.push(row), (error) => { throw error; });
  assert.equal(rows.length, 1);
  const verdict = compareRows(formations, rows, rows, () => { throw new Error("Unexpected module read"); });
  assert.deepEqual(verdict, { status: "equal", faults: [] });
  const row = rows[0]!;
  assert.equal(row.matrixBuffers, input.variant === "distinct" ? 12 : 1);
  assert.equal(row.deliveryHash, row.expectedDeliveryHash);
  assert.equal(row.initialCalls, row.matrixBuffers);
  for (const memory of [row.hostMatrixCopies, row.placementMatrixCopies]) {
    const counts = memory as Record<string, number>;
    assert.equal(counts.freed, row.matrixBuffers);
    assert.equal(counts.retained, 0);
  }
  assert.equal(row.initialBytes, Number(input.count) * 64);
  assert.equal(row.repeatedBytes, 0);
  assert.equal(row.editedBytes, 64);
  assert.equal(row.playbackBytes, 61 * 64);
  if (input.variant === "turn") {
    assert.ok(row.deformationInputHash);
    assert.ok(row.deformationOutputHash);
    assert.notEqual(row.deformationInputHash, row.deformationOutputHash);
    for (const key of ["joint", "morph", "material", "unchangedPose", "particles"]) {
      const sample = row[key] as { frames: number; budgetMs: number; missedFrames: number; maxMs: number };
      assert.equal(sample.frames, 181);
      assert.equal(sample.budgetMs, 1000 / 60);
      assert.ok(Number.isSafeInteger(sample.missedFrames));
      assert.ok(sample.missedFrames >= 0 && sample.missedFrames <= sample.frames);
      assert.equal(sample.missedFrames > 0, sample.maxMs > sample.budgetMs, key);
    }
  }
});

test("a counted delivery without owner probes fails even when every matrix reaches its slot", async () => {
  const rows: IMotionRow[] = [];
  const input = { count: "1", variant: "turn" };
  await runInput(formations, source, { input, labels: [undefined] }, 27, [],
    (row) => rows.push(row), (error) => { throw error; });
  assert.equal(rows.length, 1);
  const verdict = compareRows(formations, rows, rows, () => { throw new Error("Unexpected module read"); });
  assert.equal(verdict.status, "fault");
  assert.ok(verdict.faults.some((fault) => fault.includes("repeat.slotSamples")));
  assert.equal(rows[0]!.expectedDeliveryHash, rows[0]!.deliveryHash);
});

test.each([12, 24])("distinct prototypes keep the same places, slot edit, camera scale and count at %i slots", (count) => {
  const read = (variant: string) => {
    let products = 0;
    let scenes = 0;
    const { design, models, slotMotions } = formationInput(source, count, variant, 27, (event) => {
      if (event.type === "execute" &&
          (event.name === "model.product" || event.name === "partModel.appearance")) ++products;
      if (event.type === "service" && event.name === "model.scene") ++scenes;
      if (event.type === "execute" && event.name === "partModel.surface") ++scenes;
    });
    const runtime = geometry.AutoMovieGeometryPopulationRuntime;
    const compiled = runtime.materializeCompiledPopulation({ population: design, models });
    const slot = runtime.preparePopulationSlot(compiled);
    const slots = Array.from({ length: count }, (_, i) => slot(i));
    for (const [i, member] of slots.entries()) {
      const unique = variant === "distinct" && i > 0;
      assert.equal(member.model, unique ? "crowd-proxy-" + i : "crowd-proxy");
      assert.equal(member.prototype, unique ? member.model : "default");
    }
    return {
      products,
      scenes,
      prototypes: new Set(slots.map((s) => s.prototype)),
      positions: slots.map(({ position, rotation, scale3 }) => [position, rotation, scale3]),
      slotMotions,
    };
  };
  const repeated = read("turn");
  const distinct = read("distinct");
  assert.equal(repeated.products, 1);
  assert.equal(distinct.products, count);
  assert.equal(repeated.scenes, 1);
  assert.equal(distinct.scenes, count);
  assert.equal(repeated.prototypes.size, 1);
  assert.equal(distinct.prototypes.size, count);
  assert.deepEqual(distinct.positions, repeated.positions);
  assert.deepEqual(distinct.slotMotions, repeated.slotMotions);
});
