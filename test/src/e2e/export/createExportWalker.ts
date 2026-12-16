import { AutoMovieCoreHumanoidJointAxes, AutoMovieCoreHumanoidRestFrame, AutoMovieCoreKinematics } from "@automovie/core";
import { AutoMovieExport } from "@automovie/exchange";
import { AutoMovieHumanCanonicalBody as Body, AutoMovieHumanParameters } from "@automovie/human";
import type {
  IAutoMovieExportSource, IAutoMovieHumanCanonicalBody, IAutoMovieMesh, IAutoMovieModel,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanBody, AutoMovieMotionHumanChain, AutoMovieMotionHumanGait, AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { AutoMovieRenderHumanPolygon as Polygon } from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";

import { M_AVERAGE } from "../../internal/people/M_AVERAGE";

/** Animate the installed SDK example's edited rig with every rigid polygon module attached. */
export function createExportWalker() {
  const input = structuredClone(M_AVERAGE.params);
  input.head.face.intercanthalWidth += 4;
  const saved = AutoMovieHumanParameters.admit(input);
  assert.ok(saved.success);
  const restored = AutoMovieHumanParameters.restore(saved.value.identity);
  assert.ok(restored.success);
  const subject = "walker";
  const body = Body.prepare(restored.value.parameters, { id: subject, mass: M_AVERAGE.mass });
  const { skeleton } = body;
  const take = AutoMovieMotionHumanPerformance.prepare({
    seed: "sdk-human-export",
    performers: [{
      subject, body: AutoMovieMotionHumanBody.create(skeleton, body.profile, body.anthropometry),
      at: { x: 0, y: 0, z: 0 }, yaw: 0, proficiency: { type: "level", level: "trained" },
    }],
    composition: AutoMovieMotionHumanChain.subject(subject).play({
      name: "walk", template: AutoMovieMotionHumanGait.walk, params: { to: { x: 0, y: 0, z: 2 } },
    }).node,
  });
  if (!take.success) assert.fail(JSON.stringify(take.errors));
  const pose = take.value.pose(subject);
  const duration = take.value.end;
  const boundaries = new Set([0, duration]);
  for (const segment of take.value.segments(subject)) {
    assert.ok(!segment.attempted);
    boundaries.add(segment.entryTime).add(segment.end);
    for (const event of segment.motion.events) boundaries.add(segment.offset + event.time);
  }
  const times = [...boundaries].sort((a, b) => a - b);
  const instants = new Set(times);
  for (let i = 1; i < times.length; ++i) {
    const a = times[i - 1]!;
    const b = times[i]!;
    instants.add((2 * a + b) / 3).add((a + b) / 2).add((a + 2 * b) / 3);
  }
  for (let i = 0; i / 30 < duration; ++i) instants.add(i / 30);
  const probes = [...instants].sort((a, b) => b - a);
  const display = Body.prepareDisplay(body);
  const drawing = Polygon.build(Body.display(body));
  const model: IAutoMovieModel = {
    id: subject, name: null, origin: "generated", skeleton, body: null, asset: null, materials: [], parts: [],
  };
  const reference: number[] = [];
  try {
    drawing.object.updateMatrixWorld(true);
    const mesh = bind(body, drawing);
    model.parts.push({
      id: "body", name: null, attachedBone: null, material: null, transform: null, geometry: { type: "mesh", mesh },
    });
    // Compare the independently posed display, in registered coordinates,
    // with the recipient's skin. Reflection exchanges X and Z.
    const v = new THREE.Vector3();
    for (const t of probes) {
      const frame = pose(t);
      drawing.setPose({ posed: display.posed(frame), compression: frame.compression });
      drawing.object.updateMatrixWorld(true);
      for (const part of drawing.parts.values()) {
        const positions = part.geometry.getAttribute("position");
        for (let i = 0; i < positions.count; ++i) {
          v.fromBufferAttribute(positions, i).applyMatrix4(part.matrixWorld);
          reference.push(v.z, v.y, v.x);
        }
      }
    }
  } finally {
    drawing.dispose();
  }
  const width = reference.length / probes.length;
  probes.push(duration);
  reference.push(...reference.slice(0, width));
  const resolve = AutoMovieCoreKinematics.prepareResolvePose(
    skeleton, AutoMovieCoreHumanoidJointAxes, AutoMovieCoreHumanoidRestFrame,
  );
  const cache = new Map<number, number[][]>();
  const source = ["model", subject];
  const clip: IAutoMovieExportSource.IClip = {
    id: "walk", duration,
    channels: [
      { source, path: "translation", interpolation: "sampled", times },
      { source, path: "rotation", interpolation: "sampled", times },
      ...skeleton.bones.map(({ bone }): IAutoMovieExportSource.IChannel => ({
        source: [...source, "joint", bone], path: "rotation", interpolation: "sampled", times,
      })),
    ],
    sample(t: number): number[][] {
      const known = cache.get(t);
      if (known) return known;
      const frame = pose(t);
      assert.ok(frame.root);
      const { translation: p, rotation: q } = frame.root;
      const rotations = new Map(resolve(frame).map((joint) => [joint.bone, joint.localRotation]));
      const row = [[p.x, p.y, p.z], [q.x, q.y, q.z, q.w], ...skeleton.bones.map(({ bone }) => {
        const r = rotations.get(bone)!;
        return [r.x, r.y, r.z, r.w];
      })];
      cache.set(t, row);
      return row;
    },
  };
  return {
    probes, reference, width, walk: { times, tracks: skeleton.bones.length + 2 },
    deliver: (format: "gltf" | "glb") => deliver(model, clip, format),
  };
}

/** Reflect each module into scene space, reversing the winding and retaining its actual carrier. */
function bind(body: IAutoMovieHumanCanonicalBody.IBody, drawing: Polygon.IDrawing): IAutoMovieMesh {
  const joints = body.skeleton.bones.map(({ bone }) => bone);
  const carriers = new Map<string, number>(body.joints.map(({ bone, carrier }) => [bone, joints.indexOf(carrier)]));
  const positions: number[] = [], indices: number[] = [], weights: number[] = [], boneIndices: number[] = [];
  const reflection = new THREE.Matrix4().fromArray(Body.REFLECTION);
  const v = new THREE.Vector3();
  for (const [id, part] of drawing.parts) {
    const joint = carriers.get(id);
    const faces = part.geometry.getIndex();
    assert.ok(joint !== undefined && joint >= 0 && faces, id);
    const source = part.geometry.getAttribute("position");
    const offset = positions.length / 3;
    for (let i = 0; i < source.count; ++i) {
      v.fromBufferAttribute(source, i).applyMatrix4(part.matrixWorld).applyMatrix4(reflection);
      positions.push(v.x, v.y, v.z);
      weights.push(1, 0, 0, 0);
      boneIndices.push(joint, 0, 0, 0);
    }
    for (let i = 0; i < faces.count; i += 3)
      indices.push(offset + faces.getX(i), offset + faces.getX(i + 2), offset + faces.getX(i + 1));
  }
  return { positions, indices, normals: null, uvs: null, skin: { joints, weights, boneIndices } };
}

async function deliver(model: IAutoMovieModel, clip: IAutoMovieExportSource.IClip, format: "glb" | "gltf") {
  const admitted = AutoMovieExport.admit({
    request: {
      type: "model", model: model.id, revision: clip.id,
      evaluation: { type: "clips", clips: [{ id: clip.id, start: 0, end: clip.duration }] },
      target: { format, recipient: "Three r187", extensions: [], influences: 4 },
      required: ["geometry", "skin", "influences", "animation", "timing"],
      allow: [
        { source: null, feature: "geometry", loss: "approximated" },
        { source: ["model", model.id, "part", "body"], feature: "skin", loss: "approximated" },
        { source: null, feature: "driver", loss: "unsupported" },
        { source: null, feature: "animation", loss: "baked" },
        { source: null, feature: "animation", loss: "approximated" },
        { source: null, feature: "timing", loss: "approximated" },
      ],
      limits: { captureBytes: 4096, outputBytes: 1024 * 1024, samples: 4096 },
      budgets: [
        { feature: "geometry", metric: "position-m", maximum: 1e-6, coverage: "sampled" },
        // Below two seconds the nearest binary32 instant is at most 2^-24 s away.
        { feature: "timing", metric: "time-s", maximum: 2 ** -24, coverage: "sampled" },
        // The coat's local tolerances gave 0.577 mm at a fingertip through
        // accumulated rotations. Halve both here and check world vertices
        // separately. Neither local budget bounds the continuous surface.
        { feature: "animation", metric: "position-m", maximum: 0.000125, coverage: "sampled" },
        { feature: "animation", metric: "angle-rad", maximum: 0.00025, coverage: "sampled" },
      ],
    },
    source: { acquire: (): IAutoMovieExportSource.IGeneration => ({
      revision: clip.id, basis: "right-handed-y-up", metersPerUnit: 1, captureBytes: 0,
      models: [model], clips: [clip], scenes: [], production: null, resources: [], outcomes: [], release(): void {},
    }) },
  });
  if (!admitted.success) assert.fail(JSON.stringify(admitted.errors));
  const plan = await admitted.value.prepare();
  if (!plan.success) assert.fail(JSON.stringify(plan.errors));
  const result = plan.value.write();
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  assert.ok(!result.value.cleanupError);
  const arm = result.value.report.outcomes.find(({ feature, source }) =>
    feature === "hierarchy" && source.at(-2) === "joint" && source.at(-1) === "leftUpperArm",
  )?.destination?.pointer;
  assert.ok(arm);
  return { files: result.value.files, arm };
}
