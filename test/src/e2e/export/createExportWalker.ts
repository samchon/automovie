import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieExport } from "@automovie/exchange";
import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryTransform,
} from "@automovie/geometry";
import { AutoMovieHumanParameters } from "@automovie/human";
import type {
  IAutoMovieExportSource,
  IAutoMovieHumanInput,
  IAutoMovieModel,
  IAutoMovieModelProducts,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import { AutoMovieMotionHumanChain, AutoMovieMotionHumanGait } from "@automovie/motions";
import assert from "node:assert/strict";
import * as THREE from "three";

import { sdkBody } from "../../fixtures/e2e-template-sdk/internal/sdkBody";
import { M_AVERAGE } from "../../internal/people/M_AVERAGE";
import { exportPolygonMesh } from "./exportPolygonMesh";

/** Animate the installed SDK example's edited rig with every rigid polygon module attached. */
export function createExportWalker() {
  const input = structuredClone(M_AVERAGE.params);
  input.head.face.intercanthalWidth += 4;
  const saved = AutoMovieHumanParameters.admit(input);
  assert.ok(saved.success);
  const restored = AutoMovieHumanParameters.restore(saved.value.identity);
  assert.ok(restored.success);
  assert.deepEqual(restored.value.parameters, input);
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  const subject = "walker";
  const human: IAutoMovieHumanInput = { ...sdkBody(subject), parameters: restored.value.parameters };
  const { location } = human;
  const original = compiler.model.product(sdkBody("original"), { type: "humanoid" });
  if (!original.success) assert.fail(JSON.stringify(original.errors));
  const eyes = ["leftEye", "rightEye"].map(
    (id) => original.value.joints.find(({ bone }) => bone === id)!.position,
  );
  const body = compiler.model.product(human, { type: "humanoid" });
  if (!body.success) assert.fail(JSON.stringify(body.errors));
  const { skeleton } = body.value;
  const modules = (pose?: IAutoMoviePose): IAutoMovieModelProducts["polygonModules"] => {
    const result = compiler.model.product(human, { type: "polygonModules", ...(pose ? { pose } : {}) });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    return result.value;
  };
  const rest = modules();
  const take = compiler.motion.author.prepare({
    type: "performance", id: "sdk-human-export", location,
    performers: [{
      id: subject, location, seed: "sdk-human-export",
      source: {
        type: "spawn", subject: human,
        frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
      profile: { proficiency: { type: "level", level: "trained" } },
      actions: AutoMovieMotionHumanChain.subject(subject).play({
        id: "cross", location,
        ...AutoMovieMotionHumanGait.walk({ to: { x: 0, y: 0, z: 2 } }),
      }).actions,
    }],
  }, { keypoints: [subject] });
  if (!take.success) assert.fail(JSON.stringify(take.errors));
  const reader = take.value;
  const pose = (filmSecond: number) => {
    const sample = reader.read({ filmSecond });
    if (!sample.success) assert.fail(JSON.stringify(sample.errors));
    const actor = sample.value.performers[0]!;
    const localPose = actor.motion?.pose;
    assert.ok(localPose && !localPose.compression && actor.bones);
    const root = AutoMovieGeometryTransform.of(
      actor.root.position,
      actor.root.rotation,
    );
    const frame: IAutoMoviePose = { ...localPose, root };
    const toWorld = AutoMovieGeometryRigidTransform.prepareCompose(actor.root);
    const bones = actor.bones.map((bone) => {
      if (bone === undefined) return undefined;
      const world = toWorld(AutoMovieGeometryRigidTransform.bone(bone));
      return {
        ...bone,
        worldPosition: world.position,
        worldRotation: world.rotation,
      };
    });
    return { frame, root, bones };
  };
  const duration = reader.interval.end;
  assert.ok(duration > 0);
  const boundaries = new Set([0, duration]);
  for (const action of reader.actions) {
    boundaries.add(action.entry).add(action.interval.end);
    for (const event of action.events) boundaries.add(event.filmSecond);
  }
  const times = [...boundaries].sort((a, b) => a - b);
  const instants = new Set(times);
  // Observe both binary64 neighbours of the source seams and both
  // binary32 neighbours of the stored knots, apart from the limits below.
  const clock = new DataView(new ArrayBuffer(8));
  for (const time of times)
    for (const side of [-1, 1]) {
      if (!time && side < 0) continue;
      clock.setFloat64(0, time);
      clock.setBigUint64(0, clock.getBigUint64(0) + BigInt(side));
      if (clock.getFloat64(0) <= duration) instants.add(clock.getFloat64(0));
      clock.setFloat32(0, time);
      clock.setUint32(0, clock.getUint32(0) + side);
      if (clock.getFloat32(0) <= duration) instants.add(clock.getFloat32(0));
    }
  for (let i = 1; i < times.length; ++i) {
    const a = times[i - 1]!;
    const b = times[i]!;
    instants.add((2 * a + b) / 3).add((a + b) / 2).add((a + 2 * b) / 3);
  }
  for (let i = 0; i / 30 < duration; ++i) instants.add(i / 30);
  const probes = [...instants].sort((a, b) => b - a);
  const model: IAutoMovieModel = {
    id: subject,
    name: null,
    origin: "generated",
    skeleton,
    body: null,
    asset: null,
    materials: [],
    parts: [],
  };
  const reference: number[] = [];
  const frames = [];
  const radii = skeleton.bones.map(() => 0);
  try {
    const mesh = exportPolygonMesh(skeleton, rest);
    const origins: THREE.Vector3[] = [];
    for (const { parent, rest } of skeleton.bones) {
      const origin = new THREE.Vector3().copy(rest.translation);
      if (parent)
        origin.add(origins[skeleton.bones.findIndex(({ bone }) => bone === parent)]!);
      origins.push(origin);
    }
    const vertex = new THREE.Vector3();
    for (let i = 0; i < mesh.positions.length; i += 3) {
      const joint = mesh.skin!.boneIndices[4 * (i / 3)]!;
      radii[joint] =
        Math.max(radii[joint]!, vertex.fromArray(mesh.positions, i).distanceTo(origins[joint]!));
    }
    model.parts.push({
      id: "body",
      name: null,
      attachedBone: null,
      material: null,
      transform: null,
      geometry: { type: "mesh", mesh },
    });
    // Read posed vertices independently of the recipient's rigid skin binding.
    for (const t of probes) {
      const { frame, root, bones } = pose(t);
      const joints = bones.filter((bone): bone is IAutoMovieResolvedBone => bone !== undefined);
      frames.push({ root, joints });
      const posed = modules(frame);
      assert.equal(posed.length, rest.length);
      for (const [index, part] of posed.entries()) {
        assert.equal(part.bone, rest[index]!.bone);
        assert.equal(part.positions.length, rest[index]!.positions.length);
        const xyz = part.positions;
        for (let i = 0; i < xyz.length; i += 3)
          reference.push(xyz[i + 2]!, xyz[i + 1]!, xyz[i]!);
      }
    }
  } finally {
    compiler.close();
  }
  const width = reference.length / probes.length;
  probes.push(duration);
  frames.push(frames[0]!);
  reference.push(...reference.slice(0, width));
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
    // The single continuous walk has identical exact limits. The adjacent
    // observations above independently challenge this declaration.
    sample(t: number, side): number[][] {
      if (side !== "at") assert.ok(boundaries.has(t));
      const { root, bones } = pose(t);
      const { translation: p, rotation: q } = root;
      return [[p.x, p.y, p.z], [q.x, q.y, q.z, q.w], ...skeleton.bones.map((
        { bone },
      ) => {
        const r = bones[AutoMovieGeometryBoneIndex[bone]]!.localRotation;
        return [r.x, r.y, r.z, r.w];
      })];
    },
  };
  return {
    probes,
    reference,
    width,
    eyes,
    frames,
    radii,
    skeleton,
    walk: {
      times,
      tracks: skeleton.bones.length + 2,
      eyes: ["leftEye", "rightEye"].map((id) =>
        skeleton.bones.findIndex(({ bone }) => bone === id),
      ),
      arm: skeleton.bones.findIndex(({ bone }) => bone === "leftUpperArm"),
      finger: skeleton.bones.findIndex(
        ({ bone }) => bone === "leftMiddleDistal",
      ),
    },
    deliver: (format: "gltf" | "glb") => deliver(model, clip, format),
  };
}

async function deliver(
  model: IAutoMovieModel,
  clip: IAutoMovieExportSource.IClip,
  format: "glb" | "gltf",
) {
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
        // The nearest binary32 instant to any second in [0, clip.duration].
        { feature: "timing", metric: "time-s", maximum: binary32HalfStep(clip.duration), coverage: "sampled" },
        // At 3,985 calls the sampled sum of root error and rotation
        // contributions reaches 0.569 mm with a 0.25 mm root budget and
        // 0.426 mm with 0.125 mm. A uniform worst-case angular allowance
        // over the 8.51 m summed levers exceeds the 4,096-call capacity.
        // Check the actual sampled contributions and surface independently.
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
  const pointers = model.skeleton!.bones.map(({ bone }) => {
    const pointer = result.value.report.outcomes.find(({ feature, source }) =>
      feature === "hierarchy" && source.at(-2) === "joint" && source.at(-1) === bone,
    )?.destination?.pointer;
    assert.ok(pointer);
    return pointer;
  });
  return { files: result.value.files, pointers };
}

/** The largest distance from a second in [0, span] to its nearest binary32 value. */
function binary32HalfStep(span: number): number {
  const exponent: number = Math.log2(span);
  const power: number = Math.floor(exponent);
  return 2 ** (Number.isInteger(exponent) ? power - 25 : power - 24);
}
