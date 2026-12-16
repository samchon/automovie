import { AutoMovieExport } from "@automovie/exchange";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type { IAutoMovieExportSource, IAutoMovieMesh, IAutoMovieModel } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import type { IRegeneration } from "./IRegeneration";
import { checkPolygonMarks } from "./checkPolygonMarks";

/** Each rigid module follows its own canonical carrier, including non-rig joints. */
function polygon(subject: IRegeneration): IAutoMovieModel {
  const { rig } = subject;
  assert.ok(rig);
  const joints = rig.skeleton.bones.map(({ bone }) => bone);
  const indices: number[] = [];
  const positions: number[] = [];
  const boneIndices: number[] = [];
  const weights: number[] = [];
  const reflection = new THREE.Matrix4().fromArray(AutoMovieHumanCanonicalBody.REFLECTION);
  const point = new THREE.Vector3();
  for (const [id, vertices] of Object.entries(subject.parts)) {
    const module = rig.modules[id]!;
    const joint: number = joints.indexOf(module.carrier);
    assert.ok(joint >= 0, id);
    const offset: number = positions.length / 3;
    for (let i = 0; i < vertices.length; i += 3) {
      point.fromArray(vertices, i).applyMatrix4(reflection);
      positions.push(point.x, point.y, point.z);
      boneIndices.push(joint, 0, 0, 0);
      weights.push(1, 0, 0, 0);
    }
    // Baking the reflected display frame reverses the triangle winding.
    const faces: number[] = module.indices;
    for (let i = 0; i < faces.length; i += 3)
      indices.push(offset + faces[i]!, offset + faces[i + 2]!, offset + faces[i + 1]!);
  }
  const mesh: IAutoMovieMesh = {
    positions, indices, normals: null, uvs: null, skin: { joints, boneIndices, weights },
  };
  return {
    id: "subject", name: null, origin: "generated", asset: null, body: null, materials: [],
    skeleton: rig.skeleton,
    parts: [{
      id: "body", name: null, attachedBone: null, material: null, transform: null,
      geometry: { type: "mesh", mesh },
    }],
  };
}

/** Independently measure the actual GLB skin after a clean-process regeneration. */
export async function checkPolygonExport(subject: IRegeneration): Promise<void> {
  const model: IAutoMovieModel = polygon(subject);
  const admitted = AutoMovieExport.admit({
    request: {
      type: "model", model: model.id, revision: "restored", evaluation: { type: "rest" },
      target: { format: "glb", extensions: [], influences: 4, recipient: "Three.js" },
      required: ["geometry", "skin", "influences"],
      allow: [
        { source: null, feature: "geometry", loss: "approximated" },
        { source: ["model", model.id, "part", "body"], feature: "skin", loss: "approximated" },
      ],
      budgets: [{ feature: "geometry", metric: "position-m", maximum: 1e-6, coverage: "sampled" }],
      limits: { outputBytes: 1024 * 1024, captureBytes: 4096, samples: 1 },
    },
    source: { acquire: (): IAutoMovieExportSource.IGeneration => ({
      revision: "restored", basis: "right-handed-y-up", metersPerUnit: 1, captureBytes: 0,
      models: [model], clips: [], production: null, resources: [], outcomes: [], scenes: [], release(): void {},
    }) },
  });
  if (!admitted.success) assert.fail(JSON.stringify(admitted.errors));
  const prepared = await admitted.value.prepare();
  if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
  try {
    const delivery = prepared.value.write();
    if (!delivery.success) assert.fail(JSON.stringify(delivery.errors));
    assert.ok(!delivery.value.cleanupError);
    const file = delivery.value.files.find(({ name }) => name.endsWith(".glb"));
    assert.ok(file);
    const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(file.bytes).buffer, "");
    const mesh = scene.getObjectByProperty("isSkinnedMesh", true) as THREE.SkinnedMesh | undefined;
    assert.ok(mesh);
    try {
      scene.updateMatrixWorld(true);
      const point = new THREE.Vector3();
      const parts: Record<string, number[]> = {};
      const rig = subject.rig!;
      const carriers = new Map(rig.skeleton.bones.map((bone) => [bone.bone, bone]));
      const joints = mesh.geometry.getAttribute("skinIndex");
      const weights = mesh.geometry.getAttribute("skinWeight");
      const faces = mesh.geometry.getIndex();
      assert.ok(faces);
      assert.equal(mesh.skeleton.bones.length, carriers.size);
      let vertex: number = 0;
      let index: number = 0;
      for (const [id, before] of Object.entries(subject.parts)) {
        const module = rig.modules[id]!;
        const bone = carriers.get(module.carrier)!;
        const joint: number = joints.getX(vertex);
        const target = mesh.skeleton.bones[joint]!;
        const { x, y, z } = bone.rest.translation;
        assert.ok(target.position.distanceTo(new THREE.Vector3(x, y, z)) < 1e-6, id);
        for (let i = 0; i < module.indices.length; i += 3) {
          assert.equal(faces.getX(index++), vertex + module.indices[i]!);
          assert.equal(faces.getX(index++), vertex + module.indices[i + 2]!);
          assert.equal(faces.getX(index++), vertex + module.indices[i + 1]!);
        }
        const after: number[] = [];
        for (let i = 0; i < before.length; i += 3) {
          assert.equal(joints.getX(vertex), joint);
          assert.equal(weights.getX(vertex), 1);
          mesh.getVertexPosition(vertex++, point).applyMatrix4(mesh.matrixWorld);
          // Check the registered coordinates independently of the export matrix.
          after.push(point.z, point.y, point.x);
          assert.ok(Math.hypot(point.z - before[i]!, point.y - before[i + 1]!, point.x - before[i + 2]!) < 1e-6, id);
        }
        parts[id] = after;
      }
      assert.equal(vertex, mesh.geometry.getAttribute("position").count);
      assert.equal(index, faces.count);
      checkPolygonMarks({ ...subject, parts });
    } finally {
      mesh.skeleton.dispose();
      mesh.geometry.dispose();
      for (const material of [mesh.material].flat()) material.dispose();
    }
  } finally {
    prepared.value.dispose();
  }
}
