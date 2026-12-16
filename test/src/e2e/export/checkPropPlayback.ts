import { AutoMovieExport } from "@automovie/exchange";
import type {
  IAutoMovieExportFile,
  IAutoMovieExportSource,
  IAutoMovieModel,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import type { AutoMovieMotionHumanPerformance } from "@automovie/motions";
import assert from "node:assert/strict";
import * as THREE from "three";

/**
 * Measure handle geometry and prop rotation through each change of custody.
 * Motion tests separately verify hand contact and opposition on the source.
 */
export async function checkPropPlayback(
  model: IAutoMovieModel,
  performance: AutoMovieMotionHumanPerformance,
  sites: readonly { id: string; part: string }[],
  format: "glb" | "gltf",
  receive: (
    files: readonly IAutoMovieExportFile[],
    keys: number[],
    probes: number[],
    pointers: string[],
  ) => Promise<number[][][]>,
): Promise<void> {
  const boundaries = new Set<number>();
  for (const { subject } of performance.performers)
    for (const segment of performance.segments(subject)) {
      assert.ok(!segment.attempted);
      boundaries.add(segment.entryTime);
      boundaries.add(segment.end);
      for (const event of segment.motion.events)
        boundaries.add(segment.offset + event.time);
    }
  const times = Array.from(boundaries).sort((a, b) => a - b);
  const duration = times.at(-1)!;
  const frame = performance.prop(model.id);
  let previous: { time: number; pose: IAutoMovieRigidTransform } | undefined;
  const clip: IAutoMovieExportSource.IClip = {
    id: "transfer", duration,
    channels: [
      { source: ["model", model.id], path: "translation", interpolation: "sampled", times },
      { source: ["model", model.id], path: "rotation", interpolation: "sampled", times },
    ],
    sample(t: number): number[][] {
      // The pose is continuous across custody changes, including opposite quaternion signs.
      if (previous?.time !== t) previous = { time: t, pose: frame(t) };
      const { position: p, rotation: q } = previous.pose;
      return [[p.x, p.y, p.z], [q.x, q.y, q.z, q.w]];
    },
  };
  const admitted = AutoMovieExport.admit({
    request: {
      type: "model", model: model.id, revision: clip.id,
      evaluation: { type: "clips", clips: [{ id: clip.id, start: 0, end: duration }] },
      target: { format, recipient: "Three r187", extensions: [], influences: 4 },
      required: ["geometry", "animation", "timing"],
      allow: [
        { feature: "geometry", loss: "approximated", source: null },
        { feature: "timing", loss: "approximated", source: null },
        { feature: "animation", loss: "approximated", source: null },
        { feature: "animation", loss: "baked", source: null },
      ],
      budgets: [
        { feature: "geometry", metric: "position-m", maximum: 1e-6, coverage: "sampled" },
        // The nearest binary32 time is at most half an ulp away below eight seconds.
        { feature: "timing", metric: "time-s", maximum: 2 ** -22, coverage: "sampled" },
        { feature: "animation", metric: "position-m", maximum: 0.00025, coverage: "sampled" },
        { feature: "animation", metric: "angle-rad", maximum: 0.0005, coverage: "sampled" },
      ],
      limits: { captureBytes: 4096, outputBytes: 1024 * 1024, samples: 4096 },
    },
    source: { acquire: (): IAutoMovieExportSource.IGeneration => ({
      revision: clip.id, basis: "right-handed-y-up", metersPerUnit: 1, captureBytes: 0,
      clips: [clip], models: [model], scenes: [], resources: [], production: null, outcomes: [],
      release(): void {},
    }) },
  });
  if (!admitted.success) assert.fail(JSON.stringify(admitted.errors));
  const prepared = await admitted.value.prepare();
  if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
  const delivery = prepared.value.write();
  if (!delivery.success) assert.fail(JSON.stringify(delivery.errors));
  assert.ok(!delivery.value.cleanupError);
  const { files, report } = delivery.value;
  const pointers = sites.map(({ part }) => {
    const pointer = report.outcomes.find(({ feature, source }) =>
      feature === "geometry" && source[3] === part,
    )?.destination?.pointer;
    assert.ok(pointer);
    return pointer;
  });
  const handles = sites.map(({ id }) => performance.site(model.id, id));
  // Both thirds are independent of the writer's dyadic refinement points.
  // The 30 Hz viewing clock affects verification only.
  const instants = new Set(times);
  for (let i = 1; i < times.length; ++i) {
    const a = times[i - 1]!;
    const b = times[i]!;
    instants.add((2 * a + b) / 3).add((a + b) / 2).add((a + 2 * b) / 3);
  }
  for (let frame = 0; frame / 30 < duration; ++frame) instants.add(frame / 30);
  const probes = Array.from(instants).sort((a, b) => b - a);
  probes.push(duration);
  const readers = await receive(files, times, probes, pointers);
  assert.ok(readers.length);
  for (const rows of readers) {
    assert.equal(rows.length, probes.length);
    assert.deepEqual(rows[0], rows.at(-1));
  }
  for (const [i, t] of probes.entries()) {
    const { x, y, z, w } = frame(t).rotation;
    const rotation = new THREE.Quaternion(x, y, z, w).normalize();
    for (const rows of readers) {
      const turn = new THREE.Quaternion().fromArray(rows[i]!).normalize();
      assert.ok(turn.angleTo(rotation) <= 0.0005, String(t));
    }
    for (const [index, site] of handles.entries()) {
      const expected = site(t);
      if (!expected.success) assert.fail(JSON.stringify(expected.errors));
      const { x, y, z } = expected.value.position;
      const handle = new THREE.Vector3(x, y, z);
      for (const rows of readers) {
        const measured = new THREE.Vector3().fromArray(rows[i]!, 4 + index * 3);
        // 0.25 mm translation plus 0.5 mrad at a lever shorter than 0.5 m.
        const error = measured.distanceTo(handle);
        assert.ok(error <= 0.0005, JSON.stringify({ t, error }));
      }
    }
  }
}
