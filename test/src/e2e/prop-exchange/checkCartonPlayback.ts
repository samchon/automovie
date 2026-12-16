import { AutoMovieExport } from "@automovie/exchange";
import type {
  IAutoMovieExportSource,
  IAutoMovieModel,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import type { AutoMovieMotionHumanPerformance } from "@automovie/motions";
import assert from "node:assert/strict";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/** Replay the prepared world path, including the interval when neither hand carries the carton. */
export async function checkCartonPlayback(
  model: IAutoMovieModel,
  performance: AutoMovieMotionHumanPerformance,
): Promise<void> {
  const boundaries = new Set<number>();
  for (const subject of ["giver", "receiver"])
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
      target: { format: "glb", recipient: "Three r187", extensions: [], influences: 4 },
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
  const { parser, scene, animations } = await new GLTFLoader().parseAsync(Uint8Array.from(files[0]!.bytes).buffer, "");
  assert.equal(animations.length, 1);
  assert.equal(animations[0]!.tracks.length, 2);
  for (const track of animations[0]!.tracks)
    for (const t of times) assert.ok(track.times.includes(Math.fround(t)), String(t));
  const mixer = new THREE.AnimationMixer(scene);
  const action = mixer.clipAction(animations[0]!).setLoop(THREE.LoopOnce, 1);
  action.clampWhenFinished = true;
  const meshes = scene.getObjectsByProperty("isMesh", true) as THREE.Mesh[];
  try {
    assert.equal(scene.children.length, 1);
    const root = scene.children[0]!;
    const handles = ["left", "right"].map((side) => {
      const pointer = report.outcomes.find(({ feature, source }) =>
        feature === "geometry" && source[3] === side + "-handle",
      )?.destination?.pointer;
      assert.ok(pointer);
      const mesh = meshes.find((part) => "/nodes/" + parser.associations.get(part)?.nodes === pointer);
      assert.ok(mesh);
      mesh.geometry.computeBoundingBox();
      return { mesh, center: mesh.geometry.boundingBox!.getCenter(new THREE.Vector3()), site: performance.site(model.id, side) };
    });
    // The extra third is independent of the writer's dyadic refinement points.
    const probes = times.flatMap((t, i) => i === 0 ? [t] : [
      (2 * times[i - 1]! + t) / 3, (times[i - 1]! + t) / 2, t,
    ]);
    for (const t of [...probes.reverse(), duration]) {
      action.reset().play();
      mixer.setTime(t);
      scene.updateMatrixWorld(true);
      const { x, y, z, w } = frame(t).rotation;
      const turn = root.getWorldQuaternion(new THREE.Quaternion()).normalize();
      assert.ok(turn.angleTo(new THREE.Quaternion(x, y, z, w).normalize()) <= 0.0005, String(t));
      for (const { mesh, center, site } of handles) {
        const expected = site(t);
        if (!expected.success) assert.fail(JSON.stringify(expected.errors));
        const { x, y, z } = expected.value.position;
        const measured = center.clone().applyMatrix4(mesh.matrixWorld);
        // 0.25 mm translation plus 0.5 mrad at a lever shorter than 0.5 m.
        const error = measured.distanceTo(new THREE.Vector3(x, y, z));
        assert.ok(error <= 0.0005, JSON.stringify({ t, error }));
      }
    }
  } finally {
    mixer.stopAllAction();
    mixer.uncacheRoot(scene);
    for (const mesh of meshes) {
      mesh.geometry.dispose();
      for (const material of [mesh.material].flat()) material.dispose();
    }
  }
}
