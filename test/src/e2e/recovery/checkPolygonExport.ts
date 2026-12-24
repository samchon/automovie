import type { IAutoMovieModel } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import { deliverExport } from "../../fixtures/e2e-template-sdk/internal/deliverExport";
import { modelExport } from "../../fixtures/e2e-template-sdk/internal/modelExport";
import { exportPolygonMesh } from "../export/exportPolygonMesh";
import { validateGltf } from "../export/validateGltf";
import type { IRegeneration } from "./IRegeneration";
import { checkPolygonMarks } from "./checkPolygonMarks";

/** Independently measure the actual GLB skin after a clean-process regeneration. */
export async function checkPolygonExport(
  subject: IRegeneration,
): Promise<void> {
  assert.ok(subject.rig);
  const rig: NonNullable<IRegeneration["rig"]> = subject.rig;
  const model: IAutoMovieModel = {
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
        geometry: {
          type: "mesh",
          mesh: exportPolygonMesh(
            rig.skeleton,
            Object.entries(subject.parts).map(([bone, positions]) => ({
              bone,
              positions,
              ...rig.modules[bone]!,
            })),
          ),
        },
      },
    ],
  };
  const { files, report } = await deliverExport(
    modelExport({
      model,
      format: "glb",
      recipient: `Three r${THREE.REVISION}`,
    }),
  );
  await validateGltf(files);
  const file = files[0]!;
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
    const carriers = new Map(
      rig.skeleton.bones.map((bone) => [bone.bone, bone]),
    );
    const joints = mesh.geometry.getAttribute("skinIndex");
    const weights = mesh.geometry.getAttribute("skinWeight");
    const faces = mesh.geometry.getIndex();
    assert.ok(faces);
    assert.equal(mesh.skeleton.bones.length, carriers.size);
    // A name proves nothing about a joint. Bind every anatomical id through
    // the delivery report and the independent loader's node association.
    const nodes = new Map<string, THREE.Bone>();
    for (const target of mesh.skeleton.bones) {
      const pointer: string = "/nodes/" +
        parser.associations.get(target)?.nodes;
      const outcome = report.outcomes.find((item) => item.feature === "hierarchy" &&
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
      const module: NonNullable<IRegeneration["rig"]>["modules"][string] =
        rig.modules[id]!;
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
        mesh.getVertexPosition(vertex++, point).applyMatrix4(mesh.matrixWorld);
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
    checkTurns(scene, mesh, nodes, subject);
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
        mesh.getVertexPosition(vertex++, point).applyMatrix4(mesh.matrixWorld);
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
}

/**
 * Turn each bone of the imported skeleton about each of its axes and compare
 * every vertex with the turn of its carrier, composed here from the rest pose.
 */
function checkTurns(
  scene: THREE.Object3D,
  mesh: THREE.SkinnedMesh,
  nodes: ReadonlyMap<string, THREE.Bone>,
  { parts, rig }: IRegeneration,
): void {
  const { skeleton, modules } = rig!;
  const worlds: Map<string, THREE.Matrix4> = new Map();
  const chains: Map<string, readonly string[]> = new Map();
  for (const { bone, parent, rest } of skeleton.bones) {
    const world: THREE.Matrix4 = new THREE.Matrix4().compose(
      new THREE.Vector3().copy(rest.translation),
      new THREE.Quaternion().copy(rest.rotation),
      new THREE.Vector3(1, 1, 1),
    );
    worlds.set(bone, parent ? world.premultiply(worlds.get(parent)!) : world);
    chains.set(bone, [...(parent ? chains.get(parent)! : []), bone]);
  }
  const point: THREE.Vector3 = new THREE.Vector3();
  const expected: THREE.Vector3 = new THREE.Vector3();
  for (const [bone, target] of nodes) {
    const world: THREE.Matrix4 = worlds.get(bone)!;
    const kept: THREE.Quaternion = target.quaternion.clone();
    for (
      const axis of
      [
        new THREE.Vector3(1, 0, 0),
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(0, 0, 1),
      ]
    ) {
      target.rotateOnAxis(axis, Math.PI / 2);
      scene.updateMatrixWorld(true);
      const turn: THREE.Matrix4 = world.clone()
        .multiply(new THREE.Matrix4().makeRotationAxis(axis, Math.PI / 2))
        .multiply(world.clone().invert());
      let vertex: number = 0;
      for (const [id, before] of Object.entries(parts)) {
        const carried: boolean = chains.get(modules[id]!.carrier)!.includes(
          bone,
        );
        for (let i: number = 0; i < before.length; i += 3) {
          mesh.getVertexPosition(vertex++, point).applyMatrix4(
            mesh.matrixWorld,
          );
          expected.set(before[i + 2]!, before[i + 1]!, before[i]!);
          if (carried) expected.applyMatrix4(turn);
          assert.ok(
            point.distanceTo(expected) < 1e-6,
            `${id} as ${bone} turns about ${axis.toArray()}`,
          );
        }
      }
      target.quaternion.copy(kept);
    }
  }
  scene.updateMatrixWorld(true);
}
