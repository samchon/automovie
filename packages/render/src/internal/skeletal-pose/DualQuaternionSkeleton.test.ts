import { AutoMovieGeometryRigPoseOperations, AutoMovieGeometrySkinning } from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieQuaternion,
  IAutoMovieRigAxis,
  IAutoMovieRigJoint,
  IAutoMovieRigPose,
  IAutoMovieSkinRig,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { Bone, Group, Matrix4, type Object3D, Quaternion, type Skeleton, Vector3, Vector4 } from "three";
import { test } from "vitest";

import type {
  IAutoMovieRenderModelInstance,
  IAutoMovieRenderPreparedModel,
} from "../../scene";
import { prepareSceneModel } from "../scene-assembly/prepareSceneModel";
import { DualQuaternionSkeleton } from "./DualQuaternionSkeleton";
import type { PosedSkinnedMesh } from "./PosedSkinnedMesh";

const STILL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** A link of its own name on another one, with the turns about some directions. */
function hang(
  child: string,
  parent: string,
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  turns: Record<string, IAutoMovieVector3>,
): IAutoMovieRigJoint {
  return {
    id: child,
    parent,
    child,
    frame: { position, rotation },
    motion: {
      type: "axes",
      axes: Object.entries(turns).map(([id, direction]): IAutoMovieRigAxis => (
        { id, motion: "turn", direction, range: null, rest: 0 }
      )),
    },
  };
}

/** An arm along +x with a link that takes half of its twist and one that stands across it. */
const RIG: IAutoMovieSkinRig = {
  root: { position: { x: 0, y: 0, z: 0 }, rotation: STILL },
  rig: {
    type: "rig",
    id: "arm",
    links: ["base", "arm", "half", "across"].map((id) => ({ id, mass: null, solids: [] })),
    joints: [
      hang("arm", "base", { x: 0, y: 1, z: 0 }, STILL, { bend: { x: 0, y: 1, z: 0 }, twist: { x: 1, y: 0, z: 0 } }),
      hang("half", "arm", { x: 0, y: 0, z: 0 }, STILL, { roll: { x: 1, y: 0, z: 0 } }),
      hang("across", "arm", { x: 0.25, y: 0, z: 0 }, { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 }, { tilt: { x: 0, y: 1, z: 0 } }),
    ],
  },
  twists: [{ follower: { of: "half", axis: "roll" }, segment: "arm", parent: "base", end: null, fraction: 0.5 }],
};

const NEUTRAL: IAutoMovieRigPose = { root: null, values: [] };
const TILTED: IAutoMovieRigPose = {
  root: null,
  values: [{ coordinate: { of: "across", axis: "tilt" }, value: 40 }],
};
const TURNED: IAutoMovieRigPose = {
  root: { position: { x: 1, y: 2, z: -1 }, rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } },
  values: [
    ...TILTED.values,
    { coordinate: { of: "arm", axis: "bend" }, value: 30 },
    { coordinate: { of: "arm", axis: "twist" }, value: 60 },
  ],
};

interface IFixture {
  drawn: PosedSkinnedMesh;
  stage: Object3D;
  pose(pose: IAutoMovieRigPose): Float64Array;
  dispose(): void;
}

function fixture(method: "linear" | "dual-quaternion"): IFixture {
  const mesh: IAutoMovieMesh = {
    positions: [0.5, 1.25, 0, 0.25, 1, 0.25, 0.5, 1, 0.25],
    indices: [0, 1, 2],
    normals: null,
    uvs: null,
    skin: {
      method,
      joints: ["half", "across"],
      boneIndices: [1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0],
      weights: [1, 0, 0, 0, 1, 0, 0, 0, 0.25, 0.75, 0, 0],
    },
  };
  const model: IAutoMovieModel = {
    id: "arm",
    name: "arm",
    origin: "generated",
    asset: null,
    parts: [{
      id: "skin",
      name: "skin",
      geometry: { type: "mesh", mesh },
      material: null,
      attachedBone: null,
      transform: null,
    }],
    rig: RIG,
    body: null,
    materials: [],
  };
  const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
  const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
  const drawn: PosedSkinnedMesh = instance.model.parts.get("skin") as PosedSkinnedMesh;
  const { linkBones, prepareRigPoser } = AutoMovieGeometryRigPoseOperations;
  const poser: AutoMovieGeometryRigPoseOperations.IRigPoser = prepareRigPoser(RIG);
  const skin: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinMeshInto> =
    AutoMovieGeometrySkinning.prepareSkinMeshInto(mesh, linkBones(poser.rig, poser.rest.frames));
  const positions: Float64Array = new Float64Array(mesh.positions.length);
  return {
    drawn,
    stage: instance.model.object,
    pose(pose: IAutoMovieRigPose): Float64Array {
      instance.applyPose(pose);
      instance.model.object.updateMatrixWorld(true);
      return skin(linkBones(poser.rig, poser.pose({ ...pose, root: null }).frames), positions);
    },
    dispose(): void {
      instance.dispose();
      prepared.dispose();
    },
  };
}

for (const method of ["linear", "dual-quaternion"] as const)
  test(`${method} blends as the geometry package does, wherever the model stands, and comes back to rest`, (): void => {
    const sample: IFixture = fixture(method);
    try {
      for (const pose of [TILTED, TURNED, NEUTRAL, TURNED]) {
        const cpu: Float64Array = sample.pose(pose);
        for (let i: number = 0; i < 3; ++i) {
          const expected: Vector3 = new Vector3().fromArray(cpu, 3 * i);
          const position: Vector3 = new Vector3().fromBufferAttribute(
            sample.drawn.geometry.getAttribute("position"), i,
          );
          for (const actual of [
            sample.drawn.getVertexPosition(i, new Vector3()),
            sample.drawn.applyBoneTransform(i, position),
          ])
            assert.ok(actual.distanceTo(expected) <= 1e-6,
              `vertex ${i}: ${actual.toArray()} instead of ${expected.toArray()}`);
        }
      }
    } finally {
      sample.dispose();
    }
  });

test("the texture ends with each joint as a dual quaternion that moves a point as its matrix does", (): void => {
  const sample: IFixture = fixture("dual-quaternion");
  try {
    const skeleton: Skeleton = sample.drawn.skeleton;
    const count: number = skeleton.bones.length;
    assert.ok(skeleton instanceof DualQuaternionSkeleton);
    // With the arm still, the joint across it tilts forty degrees about -x.
    const tilt: Quaternion = new Quaternion(-0.3420201433256687, 0, 0, 0.9396926207859084);
    for (const pose of [TILTED, NEUTRAL, TILTED]) {
      sample.pose(pose);
      skeleton.update();
      const data: Float32Array = skeleton.boneMatrices!;
      assert.ok(data.length >= 24 * count + 4);
      const turn: Quaternion = new Quaternion().fromArray(data, data.length - 16);
      assert.ok(turn.angleTo(pose === TILTED ? tilt : new Quaternion()) < 1e-3);
      assert.ok(Math.abs(turn.length() - 1) < 1e-6);
    }
    // The model stands twice as large in a mirror, away from the origin.
    const place: Group = new Group();
    place.position.set(3, 0, 1);
    place.scale.set(-2, 2, 2);
    place.add(sample.stage);
    place.updateMatrixWorld();
    // Three asks for the texture after the first update.
    sample.pose(NEUTRAL);
    skeleton.update();
    skeleton.computeBoneTexture();
    const numbers: Float32Array = skeleton.boneMatrices!;
    assert.equal(skeleton.boneTexture!.image.data, numbers);
    const texel = (fromEnd: number): Vector4 =>
      new Vector4().fromArray(numbers, numbers.length - 4 * (fromEnd + 1));
    for (const pose of [NEUTRAL, TILTED, TURNED]) {
      sample.pose(pose);
      skeleton.update();
      const { x: scale, w: mark }: Vector4 = texel(0);
      assert.equal(mark, 2);
      assert.ok(Math.abs(scale + 2) < 1e-6);
      for (let j: number = 0; j < count; ++j) {
        assert.equal(numbers[16 * j + 3], 0);
        assert.equal(numbers[16 * j + 7], 0);
        const r: Vector4 = texel(2 * j + 1);
        const d: Vector4 = texel(2 * j + 2);
        const turn: Quaternion = new Quaternion(r.x, r.y, r.z, r.w);
        // A unit dual quaternion has a rotation of length one, square to its dual part.
        assert.ok(Math.abs(turn.length() - 1) < 1e-6);
        assert.ok(Math.abs(r.dot(d)) < 1e-6);
        const way: Quaternion = new Quaternion(2 * d.x, 2 * d.y, 2 * d.z, 2 * d.w).multiply(turn.clone().conjugate());
        const point: Vector3 = new Vector3(0.5, 1.25, -0.75);
        const moved: Vector3 = point.clone().applyQuaternion(turn)
          .add(new Vector3(way.x, way.y, way.z)).multiplyScalar(scale);
        const expected: Vector3 = point.clone().applyMatrix4(new Matrix4().fromArray(numbers, 16 * j));
        assert.ok(moved.distanceTo(expected) < 1e-5, `joint ${j}: ${moved.toArray()} instead of ${expected.toArray()}`);
      }
    }
  } finally {
    sample.dispose();
  }
});

test.each([8, 16])("retains the equal snapshot prefix across %i bone updates", (count) => {
  const bones = Array.from({ length: count }, () => new Bone());
  const skeleton = new DualQuaternionSkeleton(bones);
  try {
    skeleton.update();
    skeleton.computeBoneTexture();
    const texture = skeleton.boneTexture!;
    const version = texture.version;
    const inputs = skeleton["lastInputs"];
    let writes = 0;
    skeleton["lastInputs"] = new Proxy(inputs, {
      get: (array, key) => Reflect.get(array, key, array),
      set(array, key, value): boolean {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++writes;
        return Reflect.set(array, key, value);
      },
    });
    function compare(): void {
      const fresh = new DualQuaternionSkeleton(bones, skeleton.boneInverses);
      try {
        fresh.update();
        assert.deepEqual(skeleton.boneMatrices, fresh.boneMatrices);
      } finally {
        fresh.dispose();
      }
    }
    skeleton.update();
    assert.equal(writes, 0);
    assert.equal(texture.version, version);
    const inverse = skeleton.boneInverses[count - 1]!;
    inverse.elements[12] = 0.25;
    skeleton.update();
    assert.ok(writes > 0 && writes <= 4);
    assert.equal(texture.version, version + 1);
    compare();
    writes = 0;
    skeleton.update();
    assert.equal(writes, 0);
    assert.equal(texture.version, version + 1);
    inverse.elements[12] = 0;
    skeleton.update();
    assert.ok(writes <= 4);
    compare();
    const beforeSign = texture.version;
    const previous = inverse.elements[12];
    inverse.elements[12] = -0;
    writes = 0;
    skeleton.update();
    assert.equal(texture.version, beforeSign + 1);
    assert.ok(writes > 0 && writes <= 4);
    compare();
    inverse.elements[12] = previous;
    skeleton.update();
    // Rebinding forces a complete snapshot of the same numerical inputs.
    skeleton.refreshBinds((bone) => bone.matrixWorld);
    writes = 0;
    skeleton.update();
    assert.ok(writes > 4);
    compare();
    writes = 0;
    for (const [i, bone] of bones.entries()) bone.matrixWorld.makeTranslation(i + 1, 0, 0);
    skeleton.update();
    assert.ok(writes > 4);
    compare();
  } finally {
    skeleton.dispose();
  }
});

test("skips bone texture re-upload when bone matrices are unchanged and uploads when a bone moves", (): void => {
  const sample: IFixture = fixture("dual-quaternion");
  try {
    const skeleton: Skeleton = sample.drawn.skeleton;
    assert.ok(skeleton instanceof DualQuaternionSkeleton);
    sample.pose(TILTED);
    skeleton.update();
    skeleton.computeBoneTexture();
    const versionAfterFirst: number = skeleton.boneTexture!.version;
    // Second and third updates at the same pose must not upload again.
    skeleton.update();
    skeleton.update();
    assert.equal(skeleton.boneTexture!.version, versionAfterFirst);
    // Positive control: a pose change uploads once.
    sample.pose(TURNED);
    skeleton.update();
    assert.equal(skeleton.boneTexture!.version, versionAfterFirst + 1);
    skeleton.update();
    assert.equal(skeleton.boneTexture!.version, versionAfterFirst + 1);
  } finally {
    sample.dispose();
  }
});
