import {
  AutoMovieArchetypeDog,
  AutoMovieArchetypeQuadruped,
} from "@automovie/archetypes";
import { AutoMovieExport } from "@automovie/exchange";
import type {
  IAutoMovieExportFile,
  IAutoMovieExportSource,
  IAutoMovieModel,
} from "@automovie/interface";
import { AutoMovieRenderPreparedModel } from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";

/** Prepare one ride for the static bind control and both animated deliveries. */
export function createExportCoat(): ICoat {
  const dog: ReturnType<typeof AutoMovieArchetypeDog.create> =
    AutoMovieArchetypeDog.create({ ...AutoMovieArchetypeDog.REFERENCE }, 1);
  assert.ok(dog.success);
  const ride: ReturnType<typeof AutoMovieArchetypeQuadruped.ride<AutoMovieArchetypeDog.Affordance, never>> =
    AutoMovieArchetypeQuadruped.ride<AutoMovieArchetypeDog.Affordance, never>(
      dog.value,
      {
        start: { x: 0, z: 0, heading: 0 },
        legs: [{ kind: "straight", length: 20 }],
        cruise: 2.69,
        startSpeed: 2.69,
        endSpeed: 2.69,
      },
      "trot",
    );
  assert.ok(ride.success);
  const path = ride.value;
  const rest = dog.value;
  const duration = 0.4;
  const speed = 2.69;
  // A contact analytically at the end may differ by a few binary64 steps.
  // Preserve the endpoint and the independent 0.2 second control explicitly.
  const times = Array.from(new Set([
    0, 0.2, duration,
    ...path.instants.map(({ time }) => time).filter((t) => t > 0 && t < duration - Number.EPSILON * 2),
  ])).sort((a, b) => a - b);
  const poses = new Map<number, number[][]>();
  const parts = rest.parts.map((part, index) => ({ part, index })).filter(
    ({ part }) => part.id !== "skin",
  );
  const clip: IAutoMovieExportSource.IClip = {
    id: "trot", duration,
    channels: [
      { source: ["model", rest.id], path: "translation", interpolation: "LINEAR", times: [0, duration] },
      ...parts.flatMap(({ part }) => (["translation", "rotation"] as const).map((
        property,
      ): IAutoMovieExportSource.IChannel => ({
        source: ["model", rest.id, "part", part.id], path: property, interpolation: "sampled", times,
      }))),
    ],
    sample(t: number): number[][] {
      const known = poses.get(t);
      if (known) return known;
      const frame = path.at(t);
      if (!frame.articulation?.success)
        assert.fail(JSON.stringify(frame.articulation?.errors));
      const model = frame.articulation.value;
      const { x, y, z } = frame.placement.translation;
      const row = [[x, y, z], ...parts.flatMap(({ index }) => {
        const { translation: p, rotation: q } = model.parts[index]!.transform!;
        return [[p.x, p.y, p.z], [q.x, q.y, q.z, q.w]];
      })];
      poses.set(t, row);
      return row;
    },
  };
  function posed(t: number) {
    // A refused ride can still return the unposed archetype.
    const { articulation, placement } = path.at(t);
    if (!articulation?.success)
      assert.fail(JSON.stringify(articulation?.errors));
    return { model: articulation.value, placement };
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
  const moving = probes.flatMap((t) => {
    const { model, placement } = t === 0 ? opening : posed(t);
    const { translation: p, rotation: q, scale: s } = placement;
    // Constant speed along +Z gives an independent reference for the
    // root. The actual placement, including rotation, drives the skin.
    assert.ok(Math.hypot(p.x, p.y, p.z - speed * t) <= 1e-6);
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
