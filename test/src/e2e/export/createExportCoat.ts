import { AutoMovieArchetypeDog, AutoMovieArchetypeQuadruped } from "@automovie/archetypes";
import { AutoMovieExport } from "@automovie/exchange";
import type { IAutoMovieExportFile, IAutoMovieExportSource, IAutoMovieModel } from "@automovie/interface";
import { AutoMovieRenderPreparedModel } from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";

interface ICoat {
  files: readonly IAutoMovieExportFile[];
  vertices: number[];
}

/** Export a trotting dog's articulated model with its original part binds. */
export async function createExportCoat(format: "glb" | "gltf"): Promise<ICoat> {
  const dog: ReturnType<typeof AutoMovieArchetypeDog.create> =
    AutoMovieArchetypeDog.create({ ...AutoMovieArchetypeDog.REFERENCE }, 1);
  assert.ok(dog.success);
  const ride: ReturnType<typeof AutoMovieArchetypeQuadruped.ride<AutoMovieArchetypeDog.Affordance, never>> =
    AutoMovieArchetypeQuadruped.ride<AutoMovieArchetypeDog.Affordance, never>(dog.value, {
      start: { x: 0, z: 0, heading: 0 }, legs: [{ kind: "straight", length: 20 }],
      cruise: 2.69, startSpeed: 2.69, endSpeed: 2.69,
    }, "trot");
  assert.ok(ride.success);
  // The fallback archetype can still be the unposed animal after a refusal.
  const { articulation } = ride.value.at(0);
  if (!articulation?.success) assert.fail(JSON.stringify(articulation?.errors));
  const model: IAutoMovieModel = articulation.value;
  const admitted: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({
    request: {
      type: "model", model: model.id, revision: "coat", evaluation: { type: "rest" },
      target: { format, recipient: "Three r187", influences: 4, extensions: [] },
      required: ["geometry", "material", "skin", "influences"],
      allow: [
        { source: null, feature: "geometry", loss: "approximated" },
        { source: ["model", model.id, "part", "skin"], feature: "skin", loss: "approximated" },
      ],
      budgets: [{ feature: "geometry", metric: "position-m", maximum: 1e-6, coverage: "sampled" }],
      limits: { captureBytes: 4096, outputBytes: 1024 * 1024, samples: 1 },
    },
    source: { acquire: (): IAutoMovieExportSource.IGeneration => ({
      revision: "coat", basis: "right-handed-y-up", metersPerUnit: 1, captureBytes: 0,
      models: [model], clips: [], production: null, resources: [], outcomes: [], scenes: [],
      release(): void {},
    }) },
  });
  assert.ok(admitted.success, JSON.stringify(admitted));
  const plan: Awaited<ReturnType<typeof admitted.value.prepare>> = await admitted.value.prepare();
  assert.ok(plan.success, JSON.stringify(plan));
  const result: ReturnType<typeof plan.value.write> = plan.value.write();
  assert.ok(result.success && !result.value.cleanupError);
  const template: ReturnType<typeof AutoMovieRenderPreparedModel.prepare> = AutoMovieRenderPreparedModel.prepare(model);
  const instance: ReturnType<typeof template.instantiate> = template.instantiate();
  try {
    instance.model.object.updateMatrixWorld(true);
    const coat: THREE.Object3D | undefined = instance.model.parts.get("skin");
    assert.ok(coat instanceof THREE.SkinnedMesh);
    const source: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = coat.geometry.getAttribute("position");
    const vertices: number[] = [];
    const position: THREE.Vector3 = new THREE.Vector3();
    const rest: THREE.Vector3 = new THREE.Vector3();
    let moved: number = 0;
    for (let i: number = 0; i < source.count; ++i) {
      coat.getVertexPosition(i, position).applyMatrix4(coat.matrixWorld);
      rest.fromBufferAttribute(source, i).applyMatrix4(coat.matrixWorld);
      moved = Math.max(moved, position.distanceTo(rest));
      vertices.push(position.x, position.y, position.z);
    }
    assert.ok(moved > 1e-6, "The coat never left its bind pose.");
    return { files: result.value.files, vertices };
  } finally {
    instance.dispose();
    template.dispose(true);
  }
}
