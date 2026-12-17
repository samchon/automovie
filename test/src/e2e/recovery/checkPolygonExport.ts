import { AutoMovieExport } from "@automovie/exchange";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  IAutoMovieExportSource,
  IAutoMovieMesh,
  IAutoMovieModel,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import type { IRegeneration } from "./IRegeneration";
import { checkPolygonMarks } from "./checkPolygonMarks";

/** Independently measure the actual GLB skin after a clean-process regeneration. */
export async function checkPolygonExport(
  subject: IRegeneration,
): Promise<void> {
  const model: IAutoMovieModel = polygon(subject);
  const admitted = AutoMovieExport.admit({
    request: {
      type: "model",
      model: model.id,
      revision: "restored",
      evaluation: { type: "rest" },
      target: {
        format: "glb",
        extensions: [],
        influences: 4,
        recipient: "Three.js",
      },
      required: ["geometry", "skin", "influences"],
      allow: [
        { source: null, feature: "geometry", loss: "approximated" },
        {
          source: ["model", model.id, "part", "body"],
          feature: "skin",
          loss: "approximated",
        },
      ],
      budgets: [
        {
          feature: "geometry",
          metric: "position-m",
          maximum: 1e-6,
          coverage: "sampled",
        },
      ],
      limits: { outputBytes: 1024 * 1024, captureBytes: 4096, samples: 1 },
    },
    source: {
      acquire: (): IAutoMovieExportSource.IGeneration => ({
        revision: "restored",
        basis: "right-handed-y-up",
        metersPerUnit: 1,
        captureBytes: 0,
        models: [model],
        clips: [],
        production: null,
        resources: [],
        outcomes: [],
        scenes: [],
        release(): void {},
      }),
    },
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
    const validator: IValidator = createRequire(__filename)("gltf-validator");
    const { issues } = await validator.validateBytes(
      Uint8Array.from(file.bytes),
    );
    assert.equal(issues.numErrors, 0, JSON.stringify(issues));
    assert.equal(issues.numWarnings, 0, JSON.stringify(issues));
    assert.ok(!issues.truncated);
    const { scene, parser } = await new GLTFLoader().parseAsync(
      Uint8Array.from(file.bytes).buffer,
      "",
    );
    const mesh = scene.getObjectByProperty(
      "isSkinnedMesh",
      true,
    ) as THREE.SkinnedMesh | undefined;
    assert.ok(mesh);
    try {
      scene.updateMatrixWorld(true);
      const point = new THREE.Vector3();
      const parts: Record<string, number[]> = {};
      const rig = subject.rig!;
      const carriers = new Map(
        rig.skeleton.bones.map((bone) => [bone.bone, bone]),
      );
      const joints = mesh.geometry.getAttribute("skinIndex");
      const weights = mesh.geometry.getAttribute("skinWeight");
      const faces = mesh.geometry.getIndex();
      assert.ok(faces);
      assert.equal(mesh.skeleton.bones.length, carriers.size);
      // Exchange anonymizes node names. Bind every anatomical id through
      // the delivery report and the independent loader's node association.
      const nodes = new Map<string, THREE.Bone>();
      for (const target of mesh.skeleton.bones) {
        const pointer: string = "/nodes/" +
          parser.associations.get(target)?.nodes;
        const outcome = prepared.value.report.outcomes.find((item) => item.feature === "hierarchy" &&
          item.source.at(-2) === "joint" && item.destination?.pointer === pointer);
        assert.ok(outcome, pointer);
        nodes.set(outcome.source.at(-1)!, target);
      }
      for (const bone of carriers.values()) {
        const target = nodes.get(bone.bone);
        assert.ok(target, bone.bone);
        if (bone.parent)
          assert.equal(target.parent, nodes.get(bone.parent), bone.bone);
      }
      assert.ok(nodes.get("leftHand")!.getWorldPosition(point).x > 0);
      assert.ok(nodes.get("rightHand")!.getWorldPosition(point).x < 0);
      let vertex: number = 0;
      let index: number = 0;
      for (const [id, before] of Object.entries(subject.parts)) {
        const module = rig.modules[id]!;
        const bone = carriers.get(module.carrier)!;
        const joint: number = joints.getX(vertex);
        const target: THREE.Bone | undefined = mesh.skeleton.bones[joint];
        assert.ok(target, id);
        assert.equal(nodes.get(module.carrier), target, id);
        const { x, y, z } = bone.rest.translation;
        assert.ok(
          target.position.distanceTo(new THREE.Vector3(x, y, z)) < 1e-6,
          id,
        );
        let volume6: number = 0;
        const a = new THREE.Vector3();
        const b = new THREE.Vector3();
        const c = new THREE.Vector3();
        for (let i = 0; i < module.indices.length; i += 3) {
          mesh.getVertexPosition(faces.getX(index), a);
          mesh.getVertexPosition(faces.getX(index + 1), b);
          mesh.getVertexPosition(faces.getX(index + 2), c);
          volume6 += a.dot(b.cross(c));
          assert.equal(faces.getX(index++), vertex + module.indices[i]!);
          assert.equal(faces.getX(index++), vertex + module.indices[i + 2]!);
          assert.equal(faces.getX(index++), vertex + module.indices[i + 1]!);
        }
        assert.ok(volume6 > 0, id + " outward winding");
        const after: number[] = [];
        for (let i = 0; i < before.length; i += 3) {
          assert.equal(joints.getX(vertex), joint);
          assert.equal(weights.getX(vertex), 1);
          mesh.getVertexPosition(vertex++, point).applyMatrix4(
            mesh.matrixWorld,
          );
          // Check the registered coordinates independently of the export matrix.
          after.push(point.z, point.y, point.x);
          assert.ok(
            Math.hypot(point.z - before[i]!, point.y - before[i + 1]!, point.x - before[i + 2]!) < 1e-6,
            id,
          );
        }
        parts[id] = after;
      }
      assert.equal(vertex, mesh.geometry.getAttribute("position").count);
      assert.equal(index, faces.count);
      checkPolygonMarks({ ...subject, parts });
      // From a T-pose, a left elbow flexes from +X towards +Z. Exercise
      // the imported hierarchy, independent of Human's clinical resolver.
      const elbow = nodes.get("leftLowerArm")!;
      elbow.rotateY(-Math.PI / 2);
      scene.updateMatrixWorld(true);
      const hand = nodes.get("leftHand")!.getWorldPosition(new THREE.Vector3());
      assert.ok(hand.z > elbow.getWorldPosition(point).z);
      vertex = 0;
      for (const id of Object.keys(subject.parts)) {
        const expected = rig.bent[id]!;
        for (let i = 0; i < expected.length; i += 3) {
          mesh.getVertexPosition(vertex++, point).applyMatrix4(
            mesh.matrixWorld,
          );
          assert.ok(
            Math.hypot(point.z - expected[i]!, point.y - expected[i + 1]!, point.x - expected[i + 2]!) < 1e-6,
            id + " elbow flexion",
          );
        }
      }
    } finally {
      mesh.skeleton.dispose();
      mesh.geometry.dispose();
      for (const material of [mesh.material].flat()) material.dispose();
    }
  } finally {
    prepared.value.dispose();
  }
}

interface IValidator {
  validateBytes(
    bytes: Uint8Array,
  ): Promise<{ issues: { numErrors: number; numWarnings: number; truncated: boolean } }>;
}

/** Each rigid module follows its own canonical carrier, including non-rig joints. */
function polygon(subject: IRegeneration): IAutoMovieModel {
  const { rig } = subject;
  assert.ok(rig);
  const joints = rig.skeleton.bones.map(({ bone }) => bone);
  const indices: number[] = [];
  const positions: number[] = [];
  const boneIndices: number[] = [];
  const weights: number[] = [];
  const reflection = new THREE.Matrix4().fromArray(
    AutoMovieHumanCanonicalBody.REFLECTION,
  );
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
    positions,
    indices,
    normals: null,
    uvs: null,
    skin: { joints, boneIndices, weights },
  };
  return {
    id: "subject",
    name: null,
    origin: "generated",
    asset: null,
    body: null,
    materials: [],
    skeleton: rig.skeleton,
    parts: [
      {
        id: "body",
        name: null,
        attachedBone: null,
        material: null,
        transform: null,
        geometry: { type: "mesh", mesh },
      },
    ],
  };
}
