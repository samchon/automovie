import {
  AutoMovieGeometryImplicitSkinning,
  AutoMovieGeometrySkinning,
} from "@automovie/geometry";
import { prepareRenderRig } from "./prepareRenderRig";
import { readRenderRig } from "./readRenderRig";
import type {
  IAutoMovieImplicitRegion,
  IAutoMovieMesh,
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieModel,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";
import type { IAutoMovieRenderPreparedModel } from "../../scene/mesh/IAutoMovieRenderPreparedModel";
import { prepareSceneModel } from "../scene-assembly/prepareSceneModel";
import { createSkinnedTubeModel } from "../test/render/createSkinnedTubeModel";
import { foldStagedTube } from "../test/render/foldStagedTube";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import type { ICorrectedRestSurface } from "./ICorrectedRestSurface";
import { prepareCorrectedRestSurface } from "./prepareCorrectedRestSurface";
import { readContactPoseKey } from "./readContactPoseKey";

const STILL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
/** The rings around the hinge, which the network moves. */
const MOVED: readonly number[] = Array.from(
  { length: 16 * 5 },
  (_: unknown, i: number): number => 16 * 6 + i,
);

/**
 * A network of two opposite units on one triangle, so either sense of a bend
 * moves the surface and neither moves it at rest. Its fold evens the rings
 * around the hinge.
 */
function correctives(): IAutoMovieMeshSkinCorrectives {
  const inputs: number[] = [1, 2, 3, 4, 5];
  return {
    network: {
      vertices: 3,
      hidden: {
        starts: Uint32Array.of(0, 5, 10),
        columns: Uint32Array.of(...inputs, ...inputs),
        values: Float32Array.of(1, -0.5, 0.7, -0.4, 0.9, -1, 0.5, -0.7, 0.4, -0.9),
      },
      output: {
        starts: Uint32Array.of(0, 4, 7),
        columns: Uint32Array.of(0, 4, 7, 8, 1, 3, 6),
        values: Float32Array.of(0.04, 0.02, -0.03, 0.02, 0.03, 0.02, -0.04),
      },
      blend: {
        starts: Uint32Array.of(0, 1, 2, 3),
        columns: Uint32Array.of(0, 1, 0),
        values: Float32Array.of(1, 1, 1),
      },
    },
    joints: [{ bone: "spine", parent: "hips", before: STILL, after: STILL }],
    swings: [],
    turns: [0, 0, 0, 1, 0, 0, 0, 1],
    carriers: ["hips", "spine"],
    moved: [...MOVED],
    places: {
      starts: Uint32Array.from(
        { length: MOVED.length + 1 },
        (_: unknown, i: number): number => 3 * i,
      ),
      columns: Uint32Array.from(MOVED.flatMap((): number[] => [0, 1, 2])),
      values: Float32Array.from(
        MOVED.flatMap((v: number): number[] => {
          const a: number = (v % 16) / 16;
          const b: number = (1 - a) * ((v % 5) / 5);
          return [a, b, 1 - a - b];
        }),
      ),
    },
    folds: {
      passes: 4,
      places: [
        {
          center: { x: 0, y: 1, z: 0 },
          radius: { x: 1, y: 0.4, z: 1 },
          share: 0.6,
          swings: [
            { bone: "spine", parent: "hips", axis: { x: 0, y: 1, z: 0 } },
          ],
          from: 0.1,
          to: 0.6,
        },
      ],
    },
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

function poseOf(
  model: IAutoMovieModel,
  flexion: number,
  twist: number = 0,
): IAutoMoviePose {
  return {
    skeleton: model.skeleton!.id,
    root: null,
    joints:
      flexion === 0 && twist === 0
        ? []
        : [{ bone: "spine", flexion, abduction: null, twist }],
  };
}

/** The CPU evaluator's surface, which motion and contact queries read. */
function evaluate(model: IAutoMovieModel, pose: IAutoMoviePose): Float64Array {
  const mesh: IAutoMovieMesh = meshOf(model);
  const rig = prepareRenderRig({ skeleton: model.skeleton! });
  return AutoMovieGeometrySkinning.prepareSkinMeshInto(
    mesh,
    readRenderRig(rig, { pose: poseOf(model, 0) }).bones,
  )(readRenderRig(rig, { pose: pose }).bones, new Float64Array(mesh.positions.length));
}

/** Compare every drawn vertex with a surface, and return the drawn normals. */
function compare(
  instance: IAutoMovieRenderModelInstance,
  expected: ArrayLike<number>,
): Float64Array {
  instance.model.object.updateMatrixWorld(true);
  const point: THREE.Vector3 = new THREE.Vector3();
  const seen: Set<number> = new Set();
  const normals: Float64Array = new Float64Array(expected.length);
  instance.model.object.traverse((piece: THREE.Object3D): void => {
    if (!isAutoMovieSkinnedMesh(piece)) return;
    const { geometry }: THREE.SkinnedMesh = piece;
    const map: Int32Array | undefined = geometry.userData.automovieSourceVertices;
    const normal: THREE.BufferAttribute = geometry.getAttribute(
      "normal",
    ) as THREE.BufferAttribute;
    for (let i: number = 0; i < normal.count; ++i) {
      const v: number = map?.[i] ?? i;
      seen.add(v);
      piece.getVertexPosition(i, point);
      const gap: number = point.distanceTo(
        new THREE.Vector3().fromArray(expected, 3 * v),
      );
      assert.ok(gap <= 1e-6, `vertex ${v} is ${gap} m off`);
      normals.set([normal.getX(i), normal.getY(i), normal.getZ(i)], 3 * v);
    }
  });
  assert.equal(seen.size, expected.length / 3);
  return normals;
}

/** The joints must turn the drawn rest normals into Three's shading of the posed surface. */
function judgeShading(
  model: IAutoMovieModel,
  pose: IAutoMoviePose,
  posed: ArrayLike<number>,
  normals: ArrayLike<number>,
): void {
  const mesh: IAutoMovieMesh = meshOf(model);
  const rig = prepareRenderRig({ skeleton: model.skeleton! });
  const turns: Float64Array = AutoMovieGeometrySkinning.prepareSkinJacobians(
    mesh,
    readRenderRig(rig, { pose: poseOf(model, 0) }).bones,
  )(readRenderRig(rig, { pose }).bones, MOVED, new Float64Array(9 * MOVED.length));
  const whole: ArrayLike<number> = shade(mesh, posed);
  MOVED.forEach((v: number, i: number): void => {
    const drawn: THREE.Vector3 = new THREE.Vector3()
      .fromArray(normals, 3 * v)
      .applyMatrix3(new THREE.Matrix3().fromArray(turns, 9 * i).transpose())
      .normalize();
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

describe("prepareCorrectedRestSurface", (): void => {
  const mesh: IAutoMovieMesh = meshOf(createSkinnedTubeModel());
  const count: number = mesh.positions.length / 3;
  const moved: number[] = [40, 41, 90];
  const keep = (): void => undefined;
  const untouched = (): void => assert.fail("The rest shape has normals of its own.");
  function offsetsOf(scale: number): Float64Array {
    const offsets: Float64Array = new Float64Array(3 * count);
    for (const v of moved)
      for (let k: number = 0; k < 3; ++k)
        offsets[3 * v + k] = scale * Math.sin(v + 2 * k);
    return offsets;
  }

  test("moves the listed vertices and takes their normals from the caller", (): void => {
    const normals: ArrayLike<number> = shade(mesh, mesh.positions);
    const surface: ICorrectedRestSurface = prepareCorrectedRestSurface(
      moved,
      mesh.indices,
      count,
      AutoMovieGeometrySkinning.resolveSmoothVertices(mesh),
    )(mesh.positions, normals);
    const offsets: Float64Array = offsetsOf(0.05);
    surface.move(offsets, (out: Float64Array): void => {
      // The normals of the last pose are gone when the next ones are written.
      assert.deepEqual(Array.from(out), Array.from(normals));
      out[3 * moved[0]!] = 2;
    });
    assert.deepEqual(
      Array.from(surface.positions),
      mesh.positions.map((x: number, i: number): number => x + offsets[i]!),
    );
    assert.equal(surface.normals[3 * moved[0]!], 2);
    // A face with a moved corner turns, so its other corners are listed too.
    const listed: Set<number> = new Set(surface.vertices);
    for (let t: number = 0; t < mesh.indices!.length; t += 3) {
      const face: number[] = Array.from(mesh.indices!.slice(t, t + 3));
      if (face.some((v: number): boolean => moved.includes(v)))
        assert.ok(face.every((v: number): boolean => listed.has(v)));
    }
    assert.ok(listed.size < count / 4);
    surface.move(null, untouched);
    assert.deepEqual(Array.from(surface.positions), Array.from(mesh.positions));
    assert.deepEqual(Array.from(surface.normals), Array.from(normals));
  });

  test("lists every copy of a point that a texture seam split", (): void => {
    // Two triangles on one edge, each with its own copies of the edge's ends.
    const surface: ICorrectedRestSurface = prepareCorrectedRestSurface(
      [0],
      [0, 1, 2, 3, 4, 5, 5, 6, 7],
      8,
      Int32Array.of(0, 1, 2, 2, 1, 5, 6, 7),
    )(new Float64Array(24), new Float64Array(24));
    assert.deepEqual([...surface.vertices], [0, 1, 2, 3, 4]);
  });

  test("a new rest shape carries the next displacements", (): void => {
    const surface: ICorrectedRestSurface = prepareCorrectedRestSurface(
      moved,
      mesh.indices,
      count,
      AutoMovieGeometrySkinning.resolveSmoothVertices(mesh),
    )(mesh.positions, mesh.normals!);
    surface.move(offsetsOf(0.05), keep);
    const wide: number[] = Array.from(
      mesh.positions,
      (x: number, i: number): number => (i % 3 === 1 ? x : 1.5 * x),
    );
    surface.reset(wide, mesh.normals!);
    assert.deepEqual(Array.from(surface.positions), wide);
    const offsets: Float64Array = offsetsOf(0.01);
    surface.move(offsets, keep);
    assert.deepEqual(
      Array.from(surface.positions),
      wide.map((x: number, i: number): number => x + offsets[i]!),
    );
  });
});

describe("a drawn skin with a corrective network", (): void => {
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
          [20, -60],
        ] as const) {
          const pose: IAutoMoviePose = poseOf(model, flexion, twist);
          instance.applyPose(pose);
          const expected: Float64Array = evaluate(model, pose);
          const normals: Float64Array = compare(instance, expected);
          const bare: Float64Array = evaluate(plain, pose);
          const reach: number = Math.max(
            ...Array.from(expected, (x: number, i: number): number =>
              Math.abs(x - bare[i]!),
            ),
          );
          if (flexion === 0) {
            assert.equal(reach, 0);
            assert.deepEqual(
              Array.from(normals),
              Array.from(Float32Array.from(mesh.normals!)),
            );
          } else {
            assert.ok(reach > 0.005, `the network moves ${reach} m`);
            judgeShading(model, pose, expected, normals);
            assert.ok(
              MOVED.some(
                (v: number): boolean =>
                  Math.abs(normals[3 * v + 1]! - mesh.normals![3 * v + 1]!) > 0.01,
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

  test("the keys of a motion hold the solved positions and normals", (): void => {
    const model: IAutoMovieModel = createModel("dual-quaternion");
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    const solved: IAutoMovieRenderModelInstance = prepared.instantiate();
    // The staged tube reaches 70 degrees after half a second.
    const { staged, motion } = foldStagedTube();
    const drawn = (one: IAutoMovieRenderModelInstance): number[] => {
      const values: number[] = [];
      one.model.object.traverse((piece: THREE.Object3D): void => {
        if (isAutoMovieSkinnedMesh(piece))
          for (const name of ["position", "normal"])
            values.push(...piece.geometry.getAttribute(name).array);
      });
      return values;
    };
    try {
      const rest: number[] = drawn(solved);
      const { write } = instance.bindBody(staged).prepare({ ...motion, interval: { start: 0, end: 0.5 } });
      for (const second of [0.5, 0]) {
        write(motion.read(second, "right"), second, "left");
        solved.applyPose(poseOf(model, 140 * second));
        const expected: number[] = drawn(solved);
        assert.equal(
          expected.some((x: number, i: number): boolean => Math.abs(x - rest[i]!) > 0.01),
          second === 0.5,
        );
        // A key rounds to 32,767ths of its largest displacement and of a normal.
        const most: number = Math.max(
          ...drawn(instance).map((x: number, i: number): number => Math.abs(x - expected[i]!)),
        );
        assert.ok(most <= 1 / 32_767, `${second} s is ${most} off`);
      }
    } finally {
      prepared.dispose(true);
    }
  });

  test("evens the folds a bend works and leaves a twist alone", (): void => {
    const model: IAutoMovieModel = createModel();
    const plain: IAutoMovieModel = createModel(undefined, (): void => undefined);
    delete meshOf(plain).skin!.correctives!.folds;
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    try {
      for (const [flexion, twist, evened] of [
        [70, 0, true],
        [0, 60, false],
      ] as const) {
        const pose: IAutoMoviePose = poseOf(model, flexion, twist);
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

  test("keeps the displacements through a live change of shape and skeleton", (): void => {
    const widen = (mesh: IAutoMovieMesh): void => {
      mesh.positions = Array.from(
        mesh.positions,
        (x: number, i: number): number => (i % 3 === 1 ? x : 1.4 * x),
      );
    };
    const model: IAutoMovieModel = createModel();
    const wide: IAutoMovieModel = createModel(undefined, widen);
    const high: IAutoMovieModel = createModel(undefined, widen);
    high.skeleton!.bones[1]!.rest = {
      ...high.skeleton!.bones[1]!.rest,
      translation: { x: 0, y: 1.1, z: 0 },
    };
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    const bent: IAutoMoviePose = poseOf(model, 60, 20);
    try {
      instance.applyPose(bent);
      compare(instance, evaluate(model, bent));
      instance.applyShape({
        positions: new Map([["tube", meshOf(wide).positions]]),
        normals: new Map([["tube", meshOf(wide).normals!]]),
      });
      for (const pose of [bent, poseOf(model, 0), poseOf(model, -40)]) {
        instance.applyPose(pose);
        compare(instance, evaluate(wide, pose));
      }
      instance.applyShape({
        positions: new Map([["tube", meshOf(high).positions]]),
        normals: new Map([["tube", meshOf(high).normals!]]),
        restTransforms: { spine: high.skeleton!.bones[1]!.rest },
      });
      for (const pose of [bent, poseOf(model, 0)]) {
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
          );
        assert.ok(field);
        return field;
      }),
      vertexRegions,
      carriers: ["hips", "spine"],
      pairs: [[0, 1]],
      clearance: 0.00025,
    };
    const rig = prepareRenderRig({ skeleton: model.skeleton! });
    const rest: readonly IAutoMovieResolvedBone[] = readRenderRig(rig, { pose: poseOf(model, 0) }).bones;
    const folded: IAutoMoviePose = poseOf(model, 150);
    const expected: Float64Array = evaluate(model, folded);
    const projection: AutoMovieGeometryImplicitSkinning.IProjection =
      AutoMovieGeometryImplicitSkinning.prepareContact({
        ...mesh.contact,
        carriers: [0, 1],
        restBones: rest,
        restPositions: mesh.positions,
        indices: mesh.indices,
        restNormals: mesh.normals,
      })(readRenderRig(rig, { pose: folded }).bones, expected);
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
        const open: IAutoMoviePose = poseOf(model, 25);
        instance.applyPose(open, observe);
        assert.equal(touched, 0);
        compare(instance, evaluate(model, open));
        instance.applyPose(poseOf(model, 0), observe);
        assert.equal(touched, 0);
        compare(instance, mesh.positions);
      }
    } finally {
      prepared.dispose(true);
    }
  });

  test("draws either of the two latest poses again without solving it", (): void => {
    const model: IAutoMovieModel = createModel();
    const network: IAutoMovieMeshSkinCorrectives = meshOf(model).skin!.correctives!;
    const { starts }: IAutoMovieMeshSkinCorrectives.IRows = network.places;
    let reads: number = 0;
    // The evaluator reads the first row's start once per solve.
    network.places = {
      ...network.places,
      get starts(): Uint32Array {
        ++reads;
        return starts;
      },
    };
    const [drawn, measured, later]: IAutoMoviePose[] = [70, -50, 30].map(
      (flexion: number): IAutoMoviePose => poseOf(model, flexion),
    );
    const surfaces: Map<IAutoMoviePose, Float64Array> = new Map(
      [drawn!, measured!, later!].map(
        (pose: IAutoMoviePose): [IAutoMoviePose, Float64Array] => [
          pose,
          evaluate(model, pose),
        ],
      ),
    );
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    function solves(pose: IAutoMoviePose): boolean {
      const before: number = reads;
      instance.applyPose(pose);
      compare(instance, surfaces.get(pose)!);
      return reads !== before;
    }
    try {
      assert.deepEqual(
        [drawn, measured, drawn, measured, later, measured, drawn].map(
          (pose: IAutoMoviePose | undefined): boolean => solves(pose!),
        ),
        [true, true, false, false, true, false, true],
      );
      // A new shape takes the poses solved on the old one with it.
      instance.applyShape({
        positions: new Map([["tube", meshOf(model).positions]]),
        normals: new Map([["tube", meshOf(model).normals!]]),
      });
      assert.ok(solves(drawn!));
    } finally {
      prepared.dispose(true);
    }
  });

  test("a pose is known by its bones, helpers and morph weights", (): void => {
    const model: IAutoMovieModel = createModel();
    const rig = prepareRenderRig({ skeleton: model.skeleton! });
    const keyOf = (
      flexion: number,
      lid: number,
      weight: number | undefined,
    ): string =>
      JSON.stringify(
        readContactPoseKey(
          readRenderRig(rig, { pose: poseOf(model, flexion) }).bones,
          [{ bone: "tongueBody", flexion: lid, abduction: null, twist: null }],
          [weight],
        ),
      );
    assert.equal(keyOf(20, 5, undefined), keyOf(20, 5, 0));
    assert.equal(
      new Set([keyOf(20, 5, 0), keyOf(21, 5, 0), keyOf(20, 6, 0), keyOf(20, 5, 0.1)])
        .size,
      4,
    );
  });

  test("limits the strain of the surface that the correctives moved", (): void => {
    const model: IAutoMovieModel = createModel();
    const mesh: IAutoMovieMesh = meshOf(model);
    mesh.skin!.strain = { maximum: 2, radii: [0.2, 0.2] };
    const rig = prepareRenderRig({ skeleton: model.skeleton! });
    const place: AutoMovieGeometryImplicitSkinning.IMeshPlacement =
      AutoMovieGeometryImplicitSkinning.prepareMeshContact(
        mesh,
        readRenderRig(rig, { pose: poseOf(model, 0) }).bones,
      ).instantiatePositions();
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    try {
      // The film returns to a pose, and to rest, without a trace of the last one.
      for (const flexion of [70, -50, 70, 0]) {
        const pose: IAutoMoviePose = poseOf(model, flexion);
        const expected: Float64Array = new Float64Array(mesh.positions.length);
        place.project(readRenderRig(rig, { pose }).bones, expected);
        instance.applyPose(pose);
        compare(instance, expected);
      }
    } finally {
      prepared.dispose(true);
    }
  });
});
