import type { IAutoMovieErrorBase } from "@automovie/interface";
import type { IAutoMovieRenderDrawScene } from "@automovie/render";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { parentPort, workerData } from "node:worker_threads";
import * as THREE from "three";

import { studies, type IStudy } from "../../src/showcase/catalog/studies";
import { declare } from "../../src/showcase/runtime/declare";
import { draw, type IInspection } from "../../src/showcase/runtime/draw";
import { prepare } from "../../src/showcase/runtime/prepare";
import { subjects } from "../../src/showcase/subjects";

const task: { mode: "metadata" | "playback"; ids: string[] } = workerData;
const port = parentPort!;
// The largest representable component of a single-precision shader matrix.
const FLOAT32_MAX = 3.4028234663852886e38;

function report(phase: string, details: object = {}): void {
  port.postMessage({ phase, ...details });
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function diagnostics(findings: readonly IAutoMovieErrorBase[]): object[] {
  return findings.map(({ domain, kind, path, severity, reason, expected, fix, location }) =>
    ({ domain, kind, path, severity, reason, expected, fix, location }));
}

async function metadata(selected: IStudy[]): Promise<void> {
  const exports = subjects(undefined);
  const factories = new Set<unknown>();
  const failures: { id: string; reason: string }[] = [];
  const passed: IStudy[] = [];
  for (const study of selected) {
    const { id, seed } = study;
    try {
      assert.equal(typeof exports[id]?.create, "function", id);
      const { recipe } = await study.load();
      assert.ok(!factories.has(recipe), id + " shares a factory");
      factories.add(recipe);
      const scene = structuredClone(recipe(seed));
      assert.deepEqual(scene, recipe(seed), id + " changed on repeat");
      const { staging } = declare(id, scene);
      const bodies = staging.bodies.map((body) => body.id);
      const events = scene.events.map((event) => event.id);
      assert.equal(new Set(bodies).size, bodies.length, id + " has duplicate bodies");
      assert.equal(new Set(events).size, events.length, id + " has duplicate events");
      assert.ok(scene.statements.length && scene.checks.length && events.length, id + " is incomplete");
      passed.push(study);
    } catch (error) {
      failures.push({ id, reason: message(error) });
    }
  }
  const cumulative = [5, 32, 100, 166].map((wave) => ({
    wave, selected: selected.filter((entry) => entry.wave <= wave).length,
    passed: passed.filter((entry) => entry.wave <= wave).length,
  }));
  report("declarations", {
    cumulative, executed: passed.map(({ id }) => id), failures,
    playback: "unexecuted", visual: "unverified",
  });
  assert.equal(failures.length, 0, "Failed declarations");
}

/** Include animated vertex buffers. A vessel can fill without moving a single object matrix. */
interface IMeshState {
  readonly path: string;
  readonly matrix: number[];
  readonly weights?: number[];
  readonly count: number;
  readonly positions: string;
}

/** Keep per-mesh evidence only at review points. The native playback hash is unchanged. */
function pose(scene: THREE.Scene, evidence?: IMeshState[]): string {
  scene.updateMatrixWorld(true);
  const hash = createHash("sha256");
  let count = 0;
  scene.traverseVisible((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const position = object.geometry.getAttribute("position");
    if (!position) return;
    assert.ok(object.matrixWorld.elements.every((component) => Math.abs(component) <= FLOAT32_MAX),
      object.name + " cannot be represented in a shader matrix");
    hash.update(JSON.stringify([object.name, object.matrixWorld.elements, object.morphTargetInfluences]));
    const bytes = new Uint8Array(position.array.buffer, position.array.byteOffset, position.array.byteLength);
    hash.update(bytes);
    if (evidence) {
      const path: string[] = [];
      for (let node: THREE.Object3D | null = object; node && node !== scene; node = node.parent)
        path.push(node.name || node.type);
      evidence.push({
        path: path.reverse().join("/"),
        matrix: object.matrixWorld.toArray(),
        weights: object.morphTargetInfluences?.slice(),
        count: position.count,
        positions: createHash("sha256").update(bytes).digest("hex"),
      });
    }
    count += position.count;
  });
  assert.ok(count, "The placed scene has no vertices");
  return hash.digest("hex");
}

/** Copy the inputs of this exact placement before the reader reuses its buffers. */
function inputs(review: IInspection) {
  const sample = review.current();
  assert.ok(sample);
  return {
    second: sample.second,
    side: sample.side,
    bodies: sample.bodies.map((body) => body.type === "absent" ? null : {
      frames: Array.from(body.frames),
      values: Array.from(body.values),
    }),
  };
}

interface ICheckpoint {
  digest: string;
  meshes: IMeshState[];
  inputs: ReturnType<typeof inputs>;
}

function compare(
  id: string,
  second: number,
  stage: "reverse" | "playback",
  scene: THREE.Scene,
  actual: string,
  expected: ICheckpoint,
  review: IInspection,
): void {
  if (actual !== expected.digest) {
    report("placement mismatch", { id, second, stage, before: expected.inputs, after: inputs(review) });
    const meshes: IMeshState[] = [];
    pose(scene, meshes);
    for (let index = 0; index < Math.max(meshes.length, expected.meshes.length); ++index) {
      const before = expected.meshes[index];
      const after = meshes[index];
      if (JSON.stringify(before) !== JSON.stringify(after))
        report("mesh mismatch", { id, second, stage, index, before, after });
    }
  }
  const reason = stage === "reverse" ? "A reverse seek changed the placed geometry at " + second
    : "A frame changed during playback";
  assert.equal(actual, expected.digest, reason);
}

async function playback(study: IStudy): Promise<void> {
  const { id, seed } = study;
  report("load", { id, seed });
  const recipe = structuredClone((await study.load()).recipe(seed));
  const session = prepare(id, recipe, (phase) => report(phase, { id }));
  let picture: IAutoMovieRenderDrawScene | undefined;
  let closed = false;
  const close = (): void => {
    if (!closed) session.close();
    closed = true;
  };
  try {
    const data = structuredClone(session.data);
    report("compiled", {
      id, interval: data.motion?.interval, findings: diagnostics(data.findings), notes: data.notes,
      audit: data.audit.state, events: data.events, bodies: data.motion?.bodies.map(({ id }) => id),
    });
    data.audit.items.forEach((item, index) => {
      if (item.state !== "passed") report("audit item", { id, index, ...item });
    });
    let review: IInspection | undefined;
    picture = draw(data, (inspection) => { review = inspection; }, close);
    assert.ok(review);
    report("bound", { id, notes: review.notes, findings: diagnostics(review.findings.slice(data.findings.length)) });
    const end = picture.durationSeconds;
    const fps = picture.fps;
    assert.ok(fps > 0 && end > 0 && end * fps <= Number.MAX_SAFE_INTEGER, "Invalid native frame range");
    const times = [...new Set([0, end / 2, end, ...data.events.map(({ seconds }) => seconds)])].sort((a, b) => a - b);
    const poses = new Map<number, ICheckpoint>();
    for (const second of times) {
      assert.ok(second >= 0 && second <= end, "A review time is outside the scene");
      await picture.seek(second);
      const meshes: IMeshState[] = [];
      const digest = pose(picture.scene, meshes);
      poses.set(second, { digest, meshes, inputs: inputs(review) });
      report("seek", { id, second, digest, active: Array.from(review.active()) });
    }
    for (const second of [...times].reverse()) {
      await picture.seek(second);
      compare(id, second, "reverse", picture.scene, pose(picture.scene), poses.get(second)!, review);
    }
    report("playing native frames", { id, fps });
    const count = Math.ceil(end * fps);
    let changed = false;
    for (let frame = 0; frame < count; ++frame) {
      const second = frame / fps;
      await picture.seek(second);
      const digest = pose(picture.scene);
      const expected = poses.get(second);
      if (expected) compare(id, second, "playback", picture.scene, digest, expected, review);
      if (digest !== poses.get(0)!.digest) changed = true;
    }
    report("placed", { id, count, changed, raster: "unexecuted" });
    report("reading loads", { id });
    const loads = session.readLoads(end / 2);
    report("loads", { id, second: loads.second, loads: loads.loads, findings: diagnostics(loads.findings) });
    assert.ok(changed, "Every native frame has the same geometry");
    assert.equal(data.notes.length, 0, "A requested event did not resolve");
    report("replayed", { id, samples: times.length, audit: data.audit.state, visual: "unverified" });
  } finally {
    picture?.dispose();
    close();
    report("closed", { id });
  }
}

async function run(): Promise<void> {
  const selected = studies.filter((study) => task.ids.includes(study.id));
  assert.equal(selected.length, task.ids.length, "The study selection is incomplete");
  if (task.mode === "metadata") await metadata(selected);
  else {
    assert.equal(selected.length, 1);
    await playback(selected[0]!);
  }
}

run().then(
  () => report("complete", { result: { state: "passed" } }),
  (error: unknown) => report("failed", { result: { state: "failed", reason: message(error) } }),
).finally(() => port.close());
