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
import { Quaternion, type Skeleton, Vector3 } from "three";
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
    skeleton: null,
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

test("the texture holds each joint's turn from bind after the matrices, and each matrix names its texel", (): void => {
  const sample: IFixture = fixture("dual-quaternion");
  try {
    const skeleton: Skeleton = sample.drawn.skeleton;
    const count: number = skeleton.bones.length;
    assert.ok(skeleton instanceof DualQuaternionSkeleton);
    skeleton.computeBoneTexture();
    const matrices: Float32Array = skeleton.boneMatrices!;
    assert.equal(skeleton.boneTexture!.image.data, matrices);
    assert.ok(matrices.length >= 20 * count);
    // The arm keeps still, so the joint across it turns by its own tilt about -x.
    for (const [pose, degrees] of [[TILTED, 40], [NEUTRAL, 0], [TILTED, 40]] as const) {
      sample.pose(pose);
      skeleton.update();
      for (let j: number = 0; j < count; ++j) {
        assert.equal(matrices[16 * j + 3], 0);
        assert.equal(matrices[16 * j + 7], 4 * count + j);
      }
      const half: number = (degrees * Math.PI) / 360;
      const turn: Quaternion = new Quaternion().fromArray(matrices, 4 * matrices[16 + 7]!);
      assert.ok(turn.angleTo(new Quaternion(-Math.sin(half), 0, 0, Math.cos(half))) < 1e-3);
      assert.ok(Math.abs(turn.length() - 1) < 1e-6);
    }
  } finally {
    sample.dispose();
  }
});
