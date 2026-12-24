import { AutoMovieExport } from "@automovie/exchange";
import type { IAutoMovieModel, IAutoMovieRigJoint } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import { deliverExport } from "../../fixtures/e2e-template-sdk/internal/deliverExport";
import { exportPolygonMesh } from "../export/exportPolygonMesh";
import { validateGltf } from "../export/validateGltf";
import type { IRegeneration } from "./IRegeneration";
import { checkPolygonMarks } from "./checkPolygonMarks";

/** Independently measure the actual GLB skin after a clean-process regeneration. */
export async function checkPolygonExport(
  subject: IRegeneration,
): Promise<void> {
  const { rig, carried }: IRegeneration = subject;
  const model: IAutoMovieModel = {
    id: "subject",
    name: null,
    origin: "generated",
    asset: null,
    body: null,
    materials: [],
    rig,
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
            rig,
            Object.entries(subject.parts).map(([id, positions]) => ({
              id,
              positions,
              ...carried[id]!,
            })),
          ),
        },
      },
    ],
  };
  const { files, report } = await deliverExport(
    AutoMovieExport.model({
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
    const holders = holdersOf(rig);
    const joints = mesh.geometry.getAttribute("skinIndex");
    const weights = mesh.geometry.getAttribute("skinWeight");
    const faces = mesh.geometry.getIndex();
    assert.ok(faces);
    assert.equal(mesh.skeleton.bones.length, rig.rig.links.length);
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
    for (const { id } of rig.rig.links) {
      const target = nodes.get(id);
      assert.ok(target, id);
      const holder = holders.get(id);
      if (holder) assert.equal(target.parent, nodes.get(holder.parent), id);
    }
    assert.ok(nodes.get("leftHand")!.getWorldPosition(point).x > 0);
    assert.ok(nodes.get("rightHand")!.getWorldPosition(point).x < 0);
    let vertex: number = 0;
    let index: number = 0;
    for (const [id, before] of Object.entries(subject.parts)) {
      const { carrier, indices }: IRegeneration["carried"][string] = carried[id]!;
      const joint: number = joints.getX(vertex);
      const target: THREE.Bone | undefined = mesh.skeleton.bones[joint];
      assert.ok(target, id);
      assert.equal(nodes.get(carrier), target, id);
      const { x, y, z } = (holders.get(carrier)?.frame ?? rig.root).position;
      assert.ok(
        target.position.distanceTo(new THREE.Vector3(x, y, z)) < 1e-6,
        id,
      );
      let volume6: number = 0;
      const a = new THREE.Vector3();
      const b = new THREE.Vector3();
      const c = new THREE.Vector3();
      for (let i = 0; i < indices.length; i += 3) {
        mesh.getVertexPosition(faces.getX(index), a);
        mesh.getVertexPosition(faces.getX(index + 1), b);
        mesh.getVertexPosition(faces.getX(index + 2), c);
        volume6 += a.dot(b.cross(c));
        for (const corner of [0, 1, 2])
          assert.equal(faces.getX(index++), vertex + indices[i + corner]!);
      }
      assert.ok(volume6 > 0, id + " outward winding");
      const after: number[] = [];
      for (let i = 0; i < before.length; i += 3) {
        assert.equal(joints.getX(vertex), joint);
        assert.equal(weights.getX(vertex), 1);
        mesh.getVertexPosition(vertex++, point).applyMatrix4(mesh.matrixWorld);
        after.push(point.x, point.y, point.z);
        assert.ok(
          Math.hypot(point.x - before[i]!, point.y - before[i + 1]!, point.z - before[i + 2]!) < 1e-6,
          id,
        );
      }
      parts[id] = after;
    }
    assert.equal(vertex, mesh.geometry.getAttribute("position").count);
    assert.equal(index, faces.count);
    checkPolygonMarks({ ...subject, parts });
    checkTurns(scene, mesh, nodes, subject);
    // From a T-pose, a left elbow flexes from +X towards +Z.
    const elbow = nodes.get("leftLowerArm")!;
    elbow.rotateY(-Math.PI / 2);
    scene.updateMatrixWorld(true);
    const hand = nodes.get("leftHand")!.getWorldPosition(new THREE.Vector3());
    assert.ok(hand.z > elbow.getWorldPosition(point).z);
  } finally {
    mesh.skeleton.dispose();
    mesh.geometry.dispose();
    for (const material of [mesh.material].flat()) material.dispose();
  }
}

/** The joint that holds each link. The root has none. */
function holdersOf(
  { rig }: IRegeneration["rig"],
): ReadonlyMap<string, IAutoMovieRigJoint> {
  return new Map(rig.joints?.map((joint) => [joint.child, joint]));
}

/**
 * Turn each bone of the imported skeleton about each of its axes and compare
 * every vertex with the turn of its carrier, composed here from the rest pose.
 */
function checkTurns(
  scene: THREE.Object3D,
  mesh: THREE.SkinnedMesh,
  nodes: ReadonlyMap<string, THREE.Bone>,
  { parts, rig, carried }: IRegeneration,
): void {
  const holders = holdersOf(rig);
  const worlds: Map<string, THREE.Matrix4> = new Map();
  const chains: Map<string, readonly string[]> = new Map();
  for (const { id } of rig.rig.links) {
    const holder: IAutoMovieRigJoint | undefined = holders.get(id);
    const { position, rotation } = holder?.frame ?? rig.root;
    const world: THREE.Matrix4 = new THREE.Matrix4().compose(
      new THREE.Vector3().copy(position),
      new THREE.Quaternion().copy(rotation),
      new THREE.Vector3(1, 1, 1),
    );
    worlds.set(id, holder ? world.premultiply(worlds.get(holder.parent)!) : world);
    chains.set(id, [...(holder ? chains.get(holder.parent)! : []), id]);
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
        const turned: boolean = chains.get(carried[id]!.carrier)!.includes(
          bone,
        );
        for (let i: number = 0; i < before.length; i += 3) {
          mesh.getVertexPosition(vertex++, point).applyMatrix4(
            mesh.matrixWorld,
          );
          expected.fromArray(before, i);
          if (turned) expected.applyMatrix4(turn);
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
