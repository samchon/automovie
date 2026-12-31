import {
  AutoMovieGeometryImplicitSkinning,
  AutoMovieGeometrySkinKeys,
  AutoMovieGeometrySkinning,
} from "@automovie/geometry";
import type {
  IAutoMovieImplicitRegion,
  IAutoMovieMesh,
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieModel,
  IAutoMovieResolvedBone,
  IAutoMovieRigPose,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieKinematicsSkinKeys } from "@automovie/kinematics";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";
import type { IAutoMovieRenderPreparedModel } from "../../scene/mesh/IAutoMovieRenderPreparedModel";
import { prepareSceneModel } from "../scene-assembly/prepareSceneModel";
import { createSkinnedTubeModel } from "../test/render/createSkinnedTubeModel";
import { createTubeRig } from "../test/render/createTubeRig";
import { foldStagedTube } from "../test/render/foldStagedTube";
import { resolveRigBones } from "../test/render/resolveRigBones";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";

/** The rings around the hinge, which the fold moves. */
const MOVED: readonly number[] = Array.from(
  { length: 16 * 5 },
  (_: unknown, i: number): number => 16 * 6 + i,
);

/** A fold around the hinge, which a bend to any side works and a twist does not. */
function correctives(): IAutoMovieMeshSkinCorrectives {
  return {
    moved: [...MOVED],
    folds: [
      {
        center: { x: 0, y: 1, z: 0 },
        radius: { x: 1, y: 0.4, z: 1 },
        plateau: 0.38,
        share: 0.6,
        passes: 4,
        swings: [
          { x: 1, y: 0, z: 0 },
          { x: -1, y: 0, z: 0 },
          { x: 0, y: 0, z: 1 },
          { x: 0, y: 0, z: -1 },
        ].map(
          (toward: IAutoMovieVector3): IAutoMovieMeshSkinCorrectives.ISwing => ({
            bone: "spine",
            parent: "hips",
            axis: { x: 0, y: 1, z: 0 },
            toward,
          }),
        ),
        from: 0.1,
        to: 0.6,
      },
    ],
  };
}
function meshOf(model: IAutoMovieModel): IAutoMovieMesh {
  const { geometry } = model.parts[0]!;
  assert.equal(geometry.type, "mesh");
  return (geometry as Extract<typeof geometry, { type: "mesh" }>).mesh;
}

function createModel(
  method?: "linear" | "dual-quaternion",
  shape: (mesh: IAutoMovieMesh) => void = (): void => undefined,
): IAutoMovieModel {
  const model: IAutoMovieModel = createSkinnedTubeModel(method);
  const mesh: IAutoMovieMesh = meshOf(model);
  shape(mesh);
  mesh.skin!.correctives = correctives();
  return model;
}

function poseOf(flexion: number, twist: number = 0): IAutoMovieRigPose {
  return {
    root: null,
    values: [
      { coordinate: { of: "spine", axis: "flexion" }, value: flexion },
      { coordinate: { of: "spine", axis: "twist" }, value: twist },
    ],
  };
}

/** The CPU evaluator's surface, which motion and contact queries read. */
function evaluate(model: IAutoMovieModel, pose: IAutoMovieRigPose): Float64Array {
  const mesh: IAutoMovieMesh = meshOf(model);
  return AutoMovieGeometrySkinning.prepareSkinMeshInto(
    mesh,
    resolveRigBones(model.rig!),
  )(resolveRigBones(model.rig!, pose), new Float64Array(mesh.positions.length));
}

/** Compare every drawn vertex with a surface, and return the normals at rest and what is added to them. */
function compare(
  instance: IAutoMovieRenderModelInstance,
  expected: ArrayLike<number>,
): { readonly normals: Float64Array; readonly turns: Float64Array } {
  instance.model.object.updateMatrixWorld(true);
  const point: THREE.Vector3 = new THREE.Vector3();
  const seen: Set<number> = new Set();
  const normals: Float64Array = new Float64Array(expected.length);
  const turns: Float64Array = new Float64Array(expected.length);
  instance.model.object.traverse((piece: THREE.Object3D): void => {
    if (!isAutoMovieSkinnedMesh(piece)) return;
    const { geometry }: THREE.SkinnedMesh = piece;
    const map: Int32Array | undefined = geometry.userData.automovieSourceVertices;
    const normal: THREE.BufferAttribute = geometry.getAttribute(
      "normal",
    ) as THREE.BufferAttribute;
    const turn: THREE.BufferAttribute | undefined = geometry.getAttribute(
      "skinTurn",
    ) as THREE.BufferAttribute | undefined;
    for (let i: number = 0; i < normal.count; ++i) {
      const v: number = map?.[i] ?? i;
      seen.add(v);
      piece.getVertexPosition(i, point);
      const gap: number = point.distanceTo(
        new THREE.Vector3().fromArray(expected, 3 * v),
      );
      assert.ok(gap <= 1e-6, `vertex ${v} is ${gap} m off`);
      normals.set([normal.getX(i), normal.getY(i), normal.getZ(i)], 3 * v);
      if (turn) turns.set([turn.getX(i), turn.getY(i), turn.getZ(i)], 3 * v);
    }
  });
  assert.equal(seen.size, expected.length / 3);
  return { normals, turns };
}

/** What is added, turned by the joints, must lead from Three's shading of the skin without folds to that with them. */
function judgeShading(
  model: IAutoMovieModel,
  pose: IAutoMovieRigPose,
  posed: ArrayLike<number>,
  bare: ArrayLike<number>,
  added: ArrayLike<number>,
): void {
  const mesh: IAutoMovieMesh = meshOf(model);
  const blends: Float64Array = AutoMovieGeometrySkinning.prepareSkinJacobians(
    mesh,
    resolveRigBones(model.rig!),
  )(resolveRigBones(model.rig!, pose), MOVED, new Float64Array(9 * MOVED.length));
  const whole: ArrayLike<number> = shade(mesh, posed);
  const plain: ArrayLike<number> = shade(mesh, bare);
  MOVED.forEach((v: number, i: number): void => {
    const drawn: THREE.Vector3 = new THREE.Vector3()
      .fromArray(added, 3 * v)
      .applyMatrix3(new THREE.Matrix3().fromArray(blends, 9 * i).transpose())
      .add(new THREE.Vector3().fromArray(plain, 3 * v));
    const gap: number = drawn.distanceTo(new THREE.Vector3().fromArray(whole, 3 * v));
    assert.ok(gap < 1e-5, `normal of vertex ${v} is ${gap} off`);
  });
}

/** Three's own shading of a whole surface. */
function shade(mesh: IAutoMovieMesh, positions: ArrayLike<number>): ArrayLike<number> {
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.BufferAttribute(Float64Array.from(positions), 3),
  );
  geometry.setAttribute(
    "normal",
    new THREE.BufferAttribute(new Float64Array(positions.length), 3),
  );
  geometry.setIndex(Array.from(mesh.indices!));
  geometry.computeVertexNormals();
  return geometry.getAttribute("normal").array;
}

describe("a drawn skin with a fold", (): void => {
  test.each([undefined, "dual-quaternion"] as const)(
    "draws what the CPU evaluator places by %s blending",
    (method): void => {
      const model: IAutoMovieModel = createModel(method);
      const mesh: IAutoMovieMesh = meshOf(model);
      const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
      const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
      const sibling: IAutoMovieRenderModelInstance = prepared.instantiate();
      const plain: IAutoMovieModel = createSkinnedTubeModel(method);
      try {
        for (const [flexion, twist] of [
          [70, 0],
          [-50, 30],
          [0, 0],
          [60, -60],
        ] as const) {
          const pose: IAutoMovieRigPose = poseOf(flexion, twist);
          instance.applyPose(pose);
          const expected: Float64Array = evaluate(model, pose);
          const { normals, turns } = compare(instance, expected);
          const bare: Float64Array = evaluate(plain, pose);
          const reach: number = Math.max(
            ...Array.from(expected, (x: number, i: number): number =>
              Math.abs(x - bare[i]!),
            ),
          );
          // The normals at rest are never written.
          assert.deepEqual(
            Array.from(normals),
            Array.from(Float32Array.from(mesh.normals!)),
          );
          if (flexion === 0) {
            assert.equal(reach, 0);
            assert.ok(turns.every((x: number): boolean => x === 0));
          } else {
            assert.ok(reach > 0.005, `the fold moves ${reach} m`);
            judgeShading(model, pose, expected, bare, turns);
            assert.ok(
              MOVED.some(
                (v: number): boolean =>
                  Math.abs(turns[3 * v + 1]!) > 0.01,
              ),
            );
          }
          compare(sibling, mesh.positions);
        }
      } finally {
        prepared.dispose(true);
      }
    },
  );

  test("the keys of a motion hold the solved positions and what is added to the normals", (): void => {
    const model: IAutoMovieModel = createModel("dual-quaternion");
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    const solved: IAutoMovieRenderModelInstance = prepared.instantiate();
    // The staged tube reaches 70 degrees after half a second.
    const { staged, motion } = foldStagedTube();
    const drawn = (one: IAutoMovieRenderModelInstance, name: string): number[] => {
      const values: number[] = [];
      one.model.object.traverse((piece: THREE.Object3D): void => {
        if (isAutoMovieSkinnedMesh(piece)) values.push(...piece.geometry.getAttribute(name).array);
      });
      return values;
    };
    try {
      const rest: number[] = drawn(solved, "position");
      const interval = { start: 0, end: 0.5 };
      const tracks = AutoMovieKinematicsSkinKeys.choose({ motion: motion.motion, body: 0, model, interval });
      assert.equal(tracks.value.length, 1);
      const { write, take } = instance.bindBody(staged).prepare({ ...motion, interval });
      take(tracks.value, interval);
      for (const second of [0.5, 0]) {
        write(motion.read(second, "right"), second, "left");
        solved.applyPose(poseOf(140 * second));
        const expected: number[] = drawn(solved, "position");
        assert.equal(
          expected.some((x: number, i: number): boolean => Math.abs(x - rest[i]!) > 0.01),
          second === 0.5,
        );
        // A key counts in 32,767ths of its largest displacement and in 16,383ths of a unit normal.
        for (const [name, step] of [
          ["position", 1 / 32_767],
          ["skinTurn", 1 / AutoMovieGeometrySkinKeys.TURN_STEPS],
        ] as const) {
          const wanted: number[] = drawn(solved, name);
          const most: number = Math.max(
            ...drawn(instance, name).map((x: number, i: number): number => Math.abs(x - wanted[i]!)),
          );
          assert.ok(most <= step, `${name} at ${second} s is ${most} off`);
        }
      }
    } finally {
      prepared.dispose(true);
    }
  });

  test("evens the folds a bend works and leaves a twist alone", (): void => {
    const model: IAutoMovieModel = createModel();
    const plain: IAutoMovieModel = createModel(undefined, (): void => undefined);
    meshOf(plain).skin!.correctives!.folds = [];
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    try {
      for (const [flexion, twist, evened] of [
        [70, 0, true],
        [0, 60, false],
      ] as const) {
        const pose: IAutoMovieRigPose = poseOf(flexion, twist);
        const expected: Float64Array = evaluate(model, pose);
        const bare: Float64Array = evaluate(plain, pose);
        const reach: number = Math.max(
          ...Array.from(expected, (x: number, i: number): number =>
            Math.abs(x - bare[i]!),
          ),
        );
        assert.equal(reach > 0.005, evened, `the fairing moves ${reach} m`);
        instance.applyPose(pose);
        compare(instance, expected);
      }
    } finally {
      prepared.dispose(true);
    }
  });

  test("keeps the displacements through a live change of shape and rig", (): void => {
    const widen = (mesh: IAutoMovieMesh): void => {
      mesh.positions = Array.from(
        mesh.positions,
        (x: number, i: number): number => (i % 3 === 1 ? x : 1.4 * x),
      );
    };
    const model: IAutoMovieModel = createModel();
    const wide: IAutoMovieModel = createModel(undefined, widen);
    const high: IAutoMovieModel = createModel(undefined, widen);
    high.rig = createTubeRig({ x: 0, y: 1.1, z: 0 });
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    const bent: IAutoMovieRigPose = poseOf(60, 20);
    try {
      instance.applyPose(bent);
      compare(instance, evaluate(model, bent));
      instance.applyShape({
        positions: new Map([["tube", meshOf(wide).positions]]),
        normals: new Map([["tube", meshOf(wide).normals!]]),
      });
      for (const pose of [bent, poseOf(0), poseOf(-40)]) {
        instance.applyPose(pose);
        compare(instance, evaluate(wide, pose));
      }
      instance.applyShape({
        positions: new Map([["tube", meshOf(high).positions]]),
        normals: new Map([["tube", meshOf(high).normals!]]),
        rig: high.rig,
      });
      for (const pose of [bent, poseOf(0)]) {
        instance.applyPose(pose);
        compare(instance, evaluate(high, pose));
      }
    } finally {
      prepared.dispose(true);
    }
  });

  test("projects contact from the corrected surface", (): void => {
    const model: IAutoMovieModel = createModel("dual-quaternion");
    const mesh: IAutoMovieMesh = meshOf(model);
    const vertexRegions: number[] = Array.from(
      { length: mesh.positions.length / 3 },
      (_: unknown, i: number): number =>
        i < 16 * 8 ? 0 : i >= 16 * 9 ? 1 : -1,
    );
    mesh.contact = {
      regions: [0, 1].map((r: number): IAutoMovieImplicitRegion => {
        const field: IAutoMovieImplicitRegion | null =
          AutoMovieGeometryImplicitSkinning.fitRegion(
            mesh.positions,
            mesh.normals!,
            vertexRegions.flatMap((v: number, i: number): number[] =>
              v === r ? [i] : [],
            ),
            [0, r, 0, 0, r + 1, 0],
            [r === 1, r === 0],
            40,
            // Each field ends 5 cm before the hinge, so the two are apart at rest.
            0.05,
          );
        assert.ok(field);
        return field;
      }),
      vertexRegions,
      carriers: ["hips", "spine"],
      pairs: [[0, 1]],
      clearance: 0.00025,
    };
    const rest: readonly IAutoMovieResolvedBone[] = resolveRigBones(model.rig!);
    const folded: IAutoMovieRigPose = poseOf(150);
    const expected: Float64Array = evaluate(model, folded);
    const projection: AutoMovieGeometryImplicitSkinning.IProjection =
      AutoMovieGeometryImplicitSkinning.prepareContact({
        ...mesh.contact,
        carriers: [0, 1],
        restBones: rest,
        restPositions: mesh.positions,
        indices: mesh.indices,
        restNormals: mesh.normals,
      })(resolveRigBones(model.rig!, folded), expected);
    assert.ok(projection.vertices.length > 0);
    projection.vertices.forEach((v: number, i: number): void => {
      for (let k: number = 0; k < 3; ++k)
        expected[3 * v + k] = expected[3 * v + k]! + projection.shifts[3 * i + k]!;
    });
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    let touched: number = -1;
    const observe = (_ms: number, _regions: number, vertices: number): void => {
      touched = vertices;
    };
    try {
      for (let round: number = 0; round < 2; ++round) {
        instance.applyPose(folded, observe);
        assert.equal(touched, projection.vertices.length);
        compare(instance, expected);
        // A pose without contact keeps the correctives and drops the shifts.
        const open: IAutoMovieRigPose = poseOf(25);
        instance.applyPose(open, observe);
        assert.equal(touched, 0);
        compare(instance, evaluate(model, open));
        instance.applyPose(poseOf(0), observe);
        assert.equal(touched, 0);
        compare(instance, mesh.positions);
      }
    } finally {
      prepared.dispose(true);
    }
  });

  test("draws the pose that is laid again without solving it, and no earlier one", (): void => {
    const model: IAutoMovieModel = createModel();
    const { folds }: IAutoMovieMeshSkinCorrectives = meshOf(model).skin!.correctives!;
    const { from, ...fold }: IAutoMovieMeshSkinCorrectives.IFold = folds[0]!;
    let reads: number = 0;
    // Every solve reads the turn where the fold sets in.
    folds[0] = {
      ...fold,
      get from(): number {
        ++reads;
        return from;
      },
    };
    const [drawn, measured]: IAutoMovieRigPose[] = [70, -50].map(
      (flexion: number): IAutoMovieRigPose => poseOf(flexion),
    );
    const surfaces: Map<IAutoMovieRigPose, Float64Array> = new Map(
      [drawn!, measured!].map(
        (pose: IAutoMovieRigPose): [IAutoMovieRigPose, Float64Array] => [
          pose,
          evaluate(model, pose),
        ],
      ),
    );
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    function solves(pose: IAutoMovieRigPose): boolean {
      const before: number = reads;
      instance.applyPose(pose);
      compare(instance, surfaces.get(pose)!);
      return reads !== before;
    }
    try {
      assert.deepEqual(
        [drawn, drawn, measured, measured, drawn].map(
          (pose: IAutoMovieRigPose | undefined): boolean => solves(pose!),
        ),
        [true, false, true, false, true],
      );
      // A new shape is solved again in the same pose.
      instance.applyShape({
        positions: new Map([["tube", meshOf(model).positions]]),
        normals: new Map([["tube", meshOf(model).normals!]]),
      });
      assert.ok(solves(drawn!));
    } finally {
      prepared.dispose(true);
    }
  });

  test("limits the strain of the surface that the correctives moved", (): void => {
    const model: IAutoMovieModel = createModel();
    const mesh: IAutoMovieMesh = meshOf(model);
    mesh.skin!.strain = { maximum: 2, radii: [0.2, 0.2] };
    const place: AutoMovieGeometryImplicitSkinning.IMeshPlacement =
      AutoMovieGeometryImplicitSkinning.prepareMeshContact(
        mesh,
        resolveRigBones(model.rig!),
      ).instantiatePositions();
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    try {
      // The film returns to a pose, and to rest, without a trace of the last one.
      for (const flexion of [70, -50, 70, 0]) {
        const pose: IAutoMovieRigPose = poseOf(flexion);
        const expected: Float64Array = new Float64Array(mesh.positions.length);
        place.project(resolveRigBones(model.rig!, pose), expected);
        instance.applyPose(pose);
        compare(instance, expected);
      }
    } finally {
      prepared.dispose(true);
    }
  });
});
