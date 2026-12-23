import { AutoMovieArchetypeDog } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieExport } from "@automovie/exchange";
import { AutoMovieMotionQuadrupedGait } from "@automovie/motions";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieExportFile,
  IAutoMovieExportSource,
  IAutoMovieModel,
} from "@automovie/interface";
import { AutoMovieRenderPreparedModel } from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";

/** Prepare one ride for the static bind control and both animated deliveries. */
export function createExportCoat(): ICoat {
  const location: IAutoMovieCompilerLocation = { file: "createExportCoat.ts", line: 17, column: 3 };
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  const dog = AutoMovieArchetypeDog.create({
    ...AutoMovieArchetypeDog.REFERENCE, id: "dog", location,
  }, 1);
  const submitted = compiler.replace([dog]);
  if (!submitted.success) assert.fail(JSON.stringify(submitted.errors));
  const reference = { type: "reference", target: dog.type, id: dog.id, location } as const;
  const built = compiler.model.compile(dog);
  if (!built.success) assert.fail(JSON.stringify(built.errors));
  const scene = compiler.model.product(built.value, { type: "scene" });
  if (!scene.success) assert.fail(JSON.stringify(scene.errors));
  const rest = scene.value;
  const modelReader = compiler.model.prepare(built.value, { tables: ["entityPose"], sites: [] });
  if (!modelReader.success) assert.fail(JSON.stringify(modelReader.errors));
  const reader = modelReader.value;
  const program = compiler.motion.author.program({
    type: "program", id: "trot", location,
    parameters: [
      { type: "leggedTiming", name: "course" },
      { type: "leggedSupport", name: "support" },
    ],
    commands: [
      { type: "solve", id: "timing", location, law: { type: "leggedTiming", timing: "course" } },
      { type: "solve", id: "move", location, law: { type: "leggedMove", timing: "timing", support: "support" } },
    ],
    outputs: ["move"],
  });
  if (!program.success) assert.fail(JSON.stringify(program.errors));
  const duration = 0.4;
  const speed = 2.69;
  const bound = program.value.bind([
    {
      type: "leggedTiming", name: "course",
      value: {
        type: "model", model: reference, tempo: 0,
        table: AutoMovieMotionQuadrupedGait.dogTrot({
          reference: 0.55, scaling: "absolute", follow: { fore: 0.3, hind: 0.3 },
          bob: 0, nod: { range: 0, timing: "bob" },
          lift: { fore: 0.04, hind: 0.04 }, fold: { fore: 45, hind: 30 },
        }),
        trajectory: {
          start: { x: 0, z: 0, heading: 0 },
          legs: [{ kind: "straight", length: 20 }],
          cruise: speed, startSpeed: speed, endSpeed: speed,
        },
      },
    },
    { type: "leggedSupport", name: "support", model: reference, ground: { type: "plane", height: 0 } },
  ]);
  compiler.close();
  if (!bound.success) assert.fail(JSON.stringify(bound.errors));
  const move = bound.value[0];
  assert.ok(move?.type === "leggedMove");
  if (!move.value.success) assert.fail(JSON.stringify(move.value.errors));
  const { plan: path, footfalls } = move.value.value;
  assert.equal(footfalls.strides[0]?.gait, "trot");
  // A contact analytically at the end may differ by a few binary64 steps.
  // Preserve the endpoint and the independent 0.2 second control explicitly.
  const times = Array.from(new Set([
    0, 0.2, duration,
    ...[...path.instants.map(({ time }) => time), ...footfalls.stances.flatMap(({ start, end }) => [start, end])].filter((t) => t > 0 && t < duration - Number.EPSILON * 2),
  ])).sort((a, b) => a - b);
  const parts = rest.parts.map((part, index) => ({ part, index })).filter(
    ({ part }) => part.id !== "skin",
  );
  const clip: IAutoMovieExportSource.IClip = {
    id: "trot", duration,
    channels: [
      // The legged root includes the gait's vertical bob and soft-reach sink,
      // so its translation is continuous rather than affine: `sampled` is
      // the contract for that.
      { source: ["model", rest.id], path: "translation", interpolation: "sampled", times },
      ...parts.flatMap(({ part }) => (["translation", "rotation"] as const).map((
        property,
      ): IAutoMovieExportSource.IChannel => ({
        source: ["model", rest.id, "part", part.id], path: property, interpolation: "sampled", times,
      }))),
    ],
    sample(t: number): number[][] {
      const { model, placement } = posed(t);
      const { x, y, z } = placement.translation;
      const row = [[x, y, z], ...parts.flatMap(({ index }) => {
        const { translation: p, rotation: q } = model.parts[index]!.transform!;
        return [[p.x, p.y, p.z], [q.x, q.y, q.z, q.w]];
      })];
      return row;
    },
  };
  function posed(t: number) {
    const sample = reader.read({ type: "entityPose", pose: path.pose(t) });
    if (!sample.success) assert.fail(JSON.stringify(sample.errors));
    const { parts, placement } = sample.value;
    return { model: { ...rest, parts: [...parts] }, placement };
  }
  const opening = posed(0);
  const vertices = measure(opening.model);
  // Keep former branch changes and add non-dyadic observations on each
  // support interval. The viewing clock never determines the writer grid.
  const instants = new Set([
    ...times,
    0.33817297,
    0.242773956,
    0.212229744,
    0.208525553,
    0.15037,
    0.087,
    0.05,
    0.28327054,
    0.06244709,
    0.01200508,
  ]);
  for (let i = 1; i < times.length; ++i) {
    const a = times[i - 1]!;
    const b = times[i]!;
    instants.add((2 * a + b) / 3).add((a + b) / 2).add((a + 2 * b) / 3);
  }
  for (let frame = 0; frame / 30 < duration; ++frame) instants.add(frame / 30);
  const probes = Array.from(instants).sort((a, b) => b - a);
  // The legged pose sinks its root below the trajectory by its gait bob and
  // the legs' soft-reach cap. It stays at or below the floor and no more than
  // its withers height below it.
  const sinkLimit: number = built.value.model.dimensions.withersHeight!;
  const moving = probes.flatMap((t) => {
    const { model, placement } = t === 0 ? opening : posed(t);
    const { translation: p, rotation: q, scale: s } = placement;
    // Constant speed along +Z on the floor plane gives an independent
    // reference for the root's horizontal path. The actual placement,
    // including its vertical sink and rotation, drives the skin.
    assert.ok(Math.hypot(p.x, p.z - speed * t) <= 1e-6);
    assert.ok(
      p.y <= 1e-6 && p.y >= -sinkLimit - 1e-6,
      `The legged root stays on or below the floor within its height: ${p.y} m, limit ${sinkLimit} m`,
    );
    const world = new THREE.Matrix4().compose(
      new THREE.Vector3(p.x, p.y, p.z), new THREE.Quaternion(q.x, q.y, q.z, q.w), new THREE.Vector3(s.x, s.y, s.z),
    );
    return measure(model, world);
  });
  probes.push(duration);
  moving.push(...moving.slice(0, vertices.length));
  return {
    probes,
    moving,
    vertices,
    deliver: (format, animated) =>
      deliver(format, animated ? rest : opening.model, animated ? clip : null),
  };
}

interface ICoat {
  vertices: number[];
  probes: number[];
  moving: number[];
  deliver(
    format: "glb" | "gltf",
    animated: boolean,
  ): Promise<readonly IAutoMovieExportFile[]>;
}

async function deliver(
  format: "glb" | "gltf",
  model: IAutoMovieModel,
  clip: IAutoMovieExportSource.IClip | null,
): Promise<readonly IAutoMovieExportFile[]> {
  const revision = clip?.id ?? "coat";
  const admitted: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({
    request: {
      type: "model", model: model.id, revision,
      evaluation: clip ? { type: "clips", clips: [{ id: clip.id, start: 0, end: clip.duration }] } : { type: "rest" },
      target: { format, recipient: "Three r187", influences: 4, extensions: [] },
      required: ["geometry", "material", "skin", "influences", ...(clip ? ["animation", "timing"] as const : [])],
      allow: [
        { source: null, feature: "geometry", loss: "approximated" },
        { source: ["model", model.id, "part", "skin"], feature: "skin", loss: "approximated" },
        ...clip ? [
          { source: null, feature: "animation", loss: "baked" },
          { source: null, feature: "animation", loss: "approximated" },
          { source: null, feature: "timing", loss: "approximated" },
        ] as const : [],
      ],
      budgets: [
        { feature: "geometry", metric: "position-m", maximum: 1e-6, coverage: "sampled" },
        ...clip ? [
          { feature: "timing", metric: "time-s", maximum: 2 ** -26, coverage: "sampled" },
          { feature: "animation", metric: "position-m", maximum: 0.00025, coverage: "sampled" },
          { feature: "animation", metric: "angle-rad", maximum: 0.0005, coverage: "sampled" },
        ] as const : [],
      ],
      limits: { captureBytes: 4096, outputBytes: 1024 * 1024, samples: clip ? 4096 : 1 },
    },
    source: { acquire: (): IAutoMovieExportSource.IGeneration => ({
      revision, basis: "right-handed-y-up", metersPerUnit: 1, captureBytes: 0,
      models: [model], clips: clip ? [clip] : [], production: null, resources: [], outcomes: [], scenes: [],
      release(): void {},
    }) },
  });
  assert.ok(admitted.success, JSON.stringify(admitted));
  const plan: Awaited<ReturnType<typeof admitted.value.prepare>> = await admitted.value.prepare();
  assert.ok(plan.success, JSON.stringify(plan));
  const result: ReturnType<typeof plan.value.write> = plan.value.write();
  assert.ok(result.success && !result.value.cleanupError);
  return result.value.files;
}

function measure(model: IAutoMovieModel, world?: THREE.Matrix4): number[] {
  const template: ReturnType<typeof AutoMovieRenderPreparedModel.prepare> = AutoMovieRenderPreparedModel.prepare(
    model,
  );
  const instance: ReturnType<typeof template.instantiate> = template.instantiate();
  try {
    instance.model.object.updateMatrixWorld(true);
    const coat: THREE.Object3D | undefined = instance.model.parts.get("skin");
    assert.ok(coat instanceof THREE.SkinnedMesh);
    const source: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = coat.geometry.getAttribute(
      "position",
    );
    const vertices: number[] = [];
    const position: THREE.Vector3 = new THREE.Vector3();
    const rest: THREE.Vector3 = new THREE.Vector3();
    let moved: number = 0;
    for (let i: number = 0; i < source.count; ++i) {
      coat.getVertexPosition(i, position).applyMatrix4(coat.matrixWorld);
      rest.fromBufferAttribute(source, i).applyMatrix4(coat.matrixWorld);
      moved = Math.max(moved, position.distanceTo(rest));
      if (world) position.applyMatrix4(world);
      vertices.push(position.x, position.y, position.z);
    }
    assert.ok(moved > 1e-6, "The coat never left its bind pose.");
    return vertices;
  } finally {
    instance.dispose();
    template.dispose(true);
  }
}
