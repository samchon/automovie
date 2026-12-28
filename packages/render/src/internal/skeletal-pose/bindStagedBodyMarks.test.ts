import { AutoMovieGeometryMeshBuildingOperations } from "@automovie/geometry";
import type {
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieModel,
  IAutoMovieQuaternion,
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieRigCoordinate,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission, AutoMovieKinematicsTreeSweep } from "@automovie/kinematics";
import { AutoMoviePhysicsPhysicalGeometry } from "@automovie/physics";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { IAutoMovieRenderBodyBinding } from "../../scene/mesh/IAutoMovieRenderBodyBinding";
import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";
import type { IAutoMovieRenderPreparedModel } from "../../scene/mesh/IAutoMovieRenderPreparedModel";
import { createPersistentCollisionWorld } from "../collision-inspection/createPersistentCollisionWorld";
import { createVersionedGeometryReadings } from "../collision-inspection/createVersionedGeometryReadings";
import { observePersistentLayerCollisions } from "../collision-inspection/observePersistentLayerCollisions";
import { syncPersistentCollisionWorld } from "../collision-inspection/syncPersistentCollisionWorld";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { SETTLED_COLLISION_LIMITS } from "../production-admission/SETTLED_COLLISION_LIMITS";
import { prepareSceneModel } from "../scene-assembly/prepareSceneModel";

type Triple = readonly [number, number, number];

/** A mark on one link: where it lies, which way it faces, and what carries it along its own axes. */
interface IMark {
  readonly id: string;
  readonly at: Triple;
  readonly turn: IAutoMovieQuaternion;
  readonly moves: readonly { readonly by: IAutoMovieRigCoordinate; readonly full: number; readonly to: Triple }[];
}

/** A subject with marks on the last of its links, which turns on the first about the vertical. */
interface ISubject {
  readonly name: string;
  /** Half sizes of the block that carries the marks. */
  readonly half: Triple;
  readonly channels: readonly string[];
  readonly marks: readonly IMark[];
  readonly silent: readonly string[];
}

const AHEAD: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const LEFT: IAutoMovieQuaternion = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
const RIGHT: IAutoMovieQuaternion = { x: 0, y: -Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

const SUBJECTS: readonly ISubject[] = [
  {
    // Both eyes look ahead, and a mouth opens below them.
    name: "a person", half: [0.08, 0.11, 0.1], channels: ["blink", "open", "pucker"], silent: ["pucker"],
    marks: [
      { id: "eye.left", at: [0.03, 0.03, 0], turn: AHEAD, moves: [{ by: { of: "blink" }, full: 1, to: [0, -0.01, 0] }] },
      { id: "eye.right", at: [-0.03, 0.03, 0], turn: AHEAD, moves: [{ by: { of: "blink" }, full: 1, to: [0, -0.01, 0] }] },
      { id: "mouth", at: [0, -0.05, 0], turn: AHEAD, moves: [{ by: { of: "open" }, full: 1, to: [0, -0.03, 0] }] },
    ],
  },
  {
    // The eyes of a horse stand at the sides of a long head and follow weights of their own.
    name: "an animal with eyes at its sides", half: [0.12, 0.2, 0.35], channels: ["lid.near", "lid.far"], silent: [],
    marks: [
      { id: "near", at: [0, 0.08, 0.1], turn: LEFT, moves: [{ by: { of: "lid.near" }, full: 1, to: [0, -0.02, 0] }] },
      { id: "far", at: [0, 0.08, 0.1], turn: RIGHT, moves: [{ by: { of: "lid.far" }, full: 1, to: [0, -0.02, 0] }] },
    ],
  },
  {
    // A gauge in volts and a tell-tale that slides as the instrument turns on its stand.
    name: "a thing with a dial", half: [0.5, 0.5, 0.05], channels: ["volts", "hum"], silent: ["hum"],
    marks: [
      { id: "needle", at: [0, 0, 0], turn: AHEAD, moves: [{ by: { of: "volts" }, full: 240, to: [0.3, 0, 0] }] },
      { id: "telltale", at: [0, -0.3, 0], turn: AHEAD, moves: [{ by: { of: "swivel", axis: "turn" }, full: 90, to: [0, 0, 0.02] }] },
    ],
  },
];

/** A small triangle over its site, with a target for each way in which it moves. */
function markMesh({ moves }: IMark): IAutoMovieMesh {
  return {
    positions: [-0.005, -0.005, 0.002, 0.005, -0.005, 0.002, 0, 0.005, 0.002], indices: [0, 1, 2], normals: null, uvs: null, skin: null,
    targets: moves.map(({ by, full, to }, i): IAutoMovieMeshMorphTarget => ({
      name: `move.${i}`, positions: [...to, ...to, ...to], normals: null,
      weight: { factors: [{ coordinate: by, curve: { points: [{ source: 0, output: 0 }, { source: full, output: 1 }] } }] },
    })),
  };
}

function vector([x, y, z]: Triple): IAutoMovieVector3 {
  return { x, y, z };
}

function build({ half, channels, marks }: ISubject): { model: IAutoMovieModel; rig: IAutoMovieResolvedRig } {
  const rig: IAutoMovieRig = {
    type: "rig", id: "subject", links: ["base", "carrier"].map((id) => ({ id, mass: null, solids: [] })),
    joints: [{
      id: "swivel", parent: "base", child: "carrier", frame: { position: { x: 0, y: 1, z: 0 }, rotation: AHEAD },
      motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0 }] },
    }],
    channels: channels.map((id) => ({ id, unit: "share", range: null, rest: 0 })),
  };
  const admitted: ReturnType<typeof AutoMovieKinematicsRigAdmission.admit> = AutoMovieKinematicsRigAdmission.admit({ rig });
  assert.ok(admitted.success);
  const block: IAutoMovieMesh = AutoMovieGeometryMeshBuildingOperations.buildConvexHull(
    [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => vector([x * half[0], y * half[1], z * half[2]])))),
  );
  const seat = AutoMovieGeometryMeshBuildingOperations.prepareMeshSeat(block);
  const ink: IAutoMovieMaterial = {
    id: "ink", name: null, baseColor: { r: 0, g: 0, b: 0, a: 1, hex: null }, metallic: 0, roughness: 1, emissive: null, opacity: 1, baseColorTexture: null,
  };
  return {
    rig: admitted.value,
    model: {
      id: "subject", name: null, origin: "generated", body: null, asset: null, materials: [ink],
      rig: { rig, root: { position: { x: 0, y: 0, z: 0 }, rotation: AHEAD } },
      parts: [
        { id: "block", name: null, geometry: { type: "mesh", mesh: block }, material: null, attachedBone: "carrier", transform: null },
        ...marks.map((mark) => ({
          id: mark.id, name: null, material: "ink", attachedBone: "carrier", transform: null,
          geometry: { type: "mesh" as const, mesh: seat(markMesh(mark), { position: vector(mark.at), rotation: mark.turn })! },
        })),
      ],
    },
  };
}

/** Draw a pose that states some coordinates, each by its owner. */
function pose(binding: IAutoMovieRenderBodyBinding, rig: IAutoMovieResolvedRig, stated: Readonly<Record<string, number>>): void {
  const values: Float64Array = Float64Array.from(rig.coordinates, ({ of, rest }) => stated[of] ?? rest);
  const swept = AutoMovieKinematicsTreeSweep.sweep({
    rig, want: {},
    pose: { body: 0, root: { position: { x: 0, y: 0, z: 0 }, rotation: AHEAD }, values, velocity: null, rates: null },
  });
  assert.ok(swept.success);
  binding.write({ type: "present", frames: swept.value.frames, values, velocities: null, rates: null, loose: [], looseSpeeds: null, cells: [] });
}

/** The middle of a drawn mark in the world. */
function middle({ model }: IAutoMovieRenderModelInstance, id: string, source: IAutoMovieModel): THREE.Vector3 {
  const node: THREE.Object3D | undefined = model.parts.get(id);
  const part = source.parts.find((one) => one.id === id)!;
  assert.ok(node instanceof THREE.Mesh && part.geometry.type === "mesh");
  const { positions, targets } = part.geometry.mesh;
  const sum: THREE.Vector3 = new THREE.Vector3();
  for (let i: number = 0; i < positions.length; i += 3) {
    sum.add(new THREE.Vector3(positions[i], positions[i + 1], positions[i + 2]));
    for (const { name, positions: way } of targets!)
      sum.addScaledVector(new THREE.Vector3(way[i], way[i + 1], way[i + 2]), node.morphTargetInfluences![node.morphTargetDictionary![name]!]!);
  }
  model.object.updateMatrixWorld(true);
  return sum.divideScalar(positions.length / 3).applyMatrix4(node.matrixWorld);
}

describe("marks that a subject declares", (): void => {
  test.each(SUBJECTS)("lie on $name, follow its rig, and leave a channel without a mark silent", (subject): void => {
    const { model, rig } = build(subject);
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    try {
      const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
      const binding: IAutoMovieRenderBodyBinding = instance.bindBody({ rig });
      assert.deepEqual(binding.silent, subject.silent);
      assert.deepEqual(readDrawFaults(instance.model.object), []);
      for (const { id, at, turn, moves } of subject.marks) {
        const ahead: THREE.Vector3 = new THREE.Vector3(0, 0, 1).applyQuaternion(new THREE.Quaternion().copy(turn));
        /** The site on the face of the block that it looks out of, at the height of the mark. */
        const seated: THREE.Vector3 = new THREE.Vector3(...at);
        const axis: "x" | "z" = Math.abs(ahead.x) > 0.5 ? "x" : "z";
        seated[axis] = Math.sign(ahead[axis]) * (subject.half[axis === "x" ? 0 : 2] + 0.002);
        const placed = (local: THREE.Vector3, degrees: number): THREE.Vector3 =>
          local.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), (degrees * Math.PI) / 180).add(new THREE.Vector3(0, 1, 0));
        const near = (expected: THREE.Vector3, what: string): void => {
          // The middle of the triangle lies a sixth of its height below that of its box.
          const drawn: THREE.Vector3 = middle(instance, id, model).add(new THREE.Vector3(0, 0.005 / 3, 0));
          assert.ok(drawn.distanceTo(expected) < 1e-6, `${id} ${what}: ${drawn.toArray()} for ${expected.toArray()}`);
        };
        pose(binding, rig, {});
        near(placed(seated, 0), "at rest");
        for (const { by, full, to } of moves)
          for (const share of [1, 0.5]) {
            pose(binding, rig, { [by.of]: share * full });
            const way: THREE.Vector3 = new THREE.Vector3(...to).multiplyScalar(share).applyQuaternion(new THREE.Quaternion().copy(turn));
            near(placed(seated.clone().add(way), by.of === "swivel" ? share * full : 0), `at ${share} of ${by.of}`);
          }
        // The subject turns with its marks, whatever they do.
        pose(binding, rig, { swivel: 30, [moves[0]!.by.of]: moves[0]!.by.of === "swivel" ? 30 : 0 });
        const share: number = moves[0]!.by.of === "swivel" ? 1 / 3 : 0;
        const way: THREE.Vector3 = new THREE.Vector3(...moves[0]!.to).multiplyScalar(share);
        near(placed(seated.clone().add(way), 30), "turned");
      }
    } finally {
      prepared.dispose(true);
    }
  });

  test("that follow what the rig lacks rest, and a subject without marks draws and moves as before", (): void => {
    const [person] = SUBJECTS;
    const { model } = build(person!);
    const { rig: bare } = build({ ...person!, channels: ["pucker"], marks: [] });
    const { model: plain } = build({ ...person!, marks: [] });
    const [marked, unmarked]: readonly IAutoMovieRenderPreparedModel[] = [prepareSceneModel(model), prepareSceneModel(plain)];
    try {
      const instance: IAutoMovieRenderModelInstance = marked!.instantiate();
      const binding: IAutoMovieRenderBodyBinding = instance.bindBody({ rig: bare });
      const rest: THREE.Vector3 = middle(instance, "mouth", model);
      pose(binding, bare, { pucker: 1 });
      assert.ok(middle(instance, "mouth", model).distanceTo(rest) < 1e-12);
      const without: IAutoMovieRenderModelInstance = unmarked!.instantiate();
      const other: IAutoMovieRenderBodyBinding = without.bindBody({ rig: bare });
      assert.deepEqual([...without.model.parts.keys()], ["block"]);
      assert.deepEqual(other.silent, ["pucker"]);
      for (const drawn of [other, binding]) pose(drawn, bare, { swivel: 40, pucker: 1 });
      const [a, b]: readonly THREE.Matrix4[] = [instance, without].map(({ model: { object, parts } }) => {
        object.updateMatrixWorld(true);
        return parts.get("block")!.matrixWorld;
      });
      assert.deepEqual(a!.elements, b!.elements);
      assert.deepEqual(readDrawFaults(without.model.object), []);
    } finally {
      marked!.dispose(true);
      unmarked!.dispose(true);
    }
  });

  test("are read again by a standing collision world each time a channel moves them", async (): Promise<void> => {
    const geometry = await AutoMoviePhysicsPhysicalGeometry.prepare();
    const { model, rig } = build({ ...SUBJECTS[0]!, marks: [] });
    const slab: IAutoMovieMesh = AutoMovieGeometryMeshBuildingOperations.buildConvexHull(
      [-0.01, 0.01].flatMap((x) => [-0.01, 0.01].flatMap((y) => [0.09, 0.11].map((z) => ({ x, y, z })))),
    );
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel({
      ...model,
      // The slab stands in the block and reaches 0.1 m further ahead as its channel opens.
      parts: [...model.parts, {
        id: "slab", name: null, material: "ink", attachedBone: "carrier", transform: null,
        geometry: { type: "mesh", mesh: { ...slab, targets: [{
          name: "reach", positions: Array.from(slab.positions, (_, i) => (i % 3 === 2 ? 0.1 : 0)), normals: null,
          weight: { factors: [{ coordinate: { of: "open" }, curve: { points: [{ source: 0, output: 0 }, { source: 1, output: 1 }] } }] },
        }] } },
      }],
      fits: [{ parts: ["block", "slab"] }],
    });
    const post: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), new THREE.MeshBasicMaterial());
    post.name = "post";
    post.position.set(0, 1, 0.2);
    try {
      const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
      const binding: IAutoMovieRenderBodyBinding = instance.bindBody({ rig });
      const scene: THREE.Scene = new THREE.Scene().add(instance.model.object, post);
      const layer: AutoMovieRenderInspection.IPlacedSceneCollisionLayer = { id: "set", root: scene, localSeconds: 0 };
      const props: AutoMovieRenderInspection.IPlacedSceneCollisionProps = {
        time: { filmTime: 0 }, layers: [layer], geometry, limits: SETTLED_COLLISION_LIMITS,
      };
      pose(binding, rig, {});
      scene.updateMatrixWorld(true);
      const cold = (): ReturnType<typeof createPersistentCollisionWorld> => createPersistentCollisionWorld(scene, createVersionedGeometryReadings());
      const world: ReturnType<typeof createPersistentCollisionWorld> = cold();
      assert.deepEqual(observePersistentLayerCollisions(world, props, layer).result.findings, []);
      for (const [open, met] of [[1, 1], [0.2, 0], [0.9, 1], [0, 0]] as const) {
        pose(binding, rig, { open });
        scene.updateMatrixWorld(true);
        assert.equal(syncPersistentCollisionWorld(world), true);
        const { result } = observePersistentLayerCollisions(world, props, layer);
        assert.equal(result.findings.length, met, `open by ${open}`);
        assert.deepEqual(result, observePersistentLayerCollisions(cold(), props, layer).result);
      }
    } finally {
      prepared.dispose(true);
      post.geometry.dispose();
      (post.material as THREE.Material).dispose();
    }
  });
});
