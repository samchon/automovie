import { AutoMovieGeometryImplicitSkinning } from "@automovie/geometry";
import type {
  IAutoMovieImplicitRegion,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieMotionSample,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";
import type { IAutoMovieRenderModelMotion } from "../../scene/mesh/IAutoMovieRenderModelMotion";
import type { IAutoMovieRenderPreparedModel } from "../../scene/mesh/IAutoMovieRenderPreparedModel";
import { prepareSceneModel } from "../scene-assembly/prepareSceneModel";
import { createSkinnedTubeModel } from "../test/render/createSkinnedTubeModel";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";

function meshOf(model: IAutoMovieModel): IAutoMovieMesh {
  const { geometry } = model.parts[0]!;
  assert.equal(geometry.type, "mesh");
  return (geometry as Extract<typeof geometry, { type: "mesh" }>).mesh;
}

/** A tube whose halves touch when it folds. */
function createModel(strained: boolean): IAutoMovieModel {
  const model: IAutoMovieModel = createSkinnedTubeModel("dual-quaternion");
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
  if (strained) mesh.skin!.strain = { maximum: 2, radii: [0.2, 0.2] };
  return model;
}

/** Fold to 140 degrees by the first second and open again by the second. */
function createMotion(model: IAutoMovieModel): IAutoMovieRenderModelMotion {
  return {
    interval: { start: 0, end: 2 },
    read: (second: number): IAutoMovieMotionSample => ({
      pose: {
        skeleton: model.skeleton!.id,
        root: null,
        joints: [{
          bone: "spine", flexion: 140 * (1 - Math.abs(second - 1)), abduction: null, twist: 0,
        }],
      },
      expression: null,
    }),
  };
}

/** Every drawn rest position and normal, before the joints move them. */
function drawn(instance: IAutoMovieRenderModelInstance): Float32Array[][] {
  const pieces: Float32Array[][] = [];
  instance.model.object.traverse((piece: THREE.Object3D): void => {
    if (isAutoMovieSkinnedMesh(piece))
      pieces.push(
        ["position", "normal"].map((name: string): Float32Array =>
          Float32Array.from(piece.geometry.getAttribute(name).array),
        ),
      );
  });
  return pieces;
}

/** Largest distance between the points of two drawn surfaces. */
function apart(a: Float32Array[][], b: Float32Array[][]): number {
  let most: number = 0;
  a.forEach(([points]: Float32Array[], piece: number): void => {
    const others: Float32Array = b[piece]![0]!;
    for (let i: number = 0; i < points!.length; i += 3)
      most = Math.max(most, Math.hypot(
        points![i]! - others[i]!,
        points![i + 1]! - others[i + 1]!,
        points![i + 2]! - others[i + 2]!,
      ));
  });
  return most;
}

/** Instants out of order, on the keys' poses and between them. */
const SECONDS: readonly number[] = [
  1, 0, 2, ...Array.from({ length: 16 }, (_: unknown, i: number): number => ((i * 7) % 16) / 8 + 0.013),
];

describe("a motion prepared before it plays", (): void => {
  test.each([false, true])(
    "draws the contact of a skin near its solved surface, strained: %s",
    (strained: boolean): void => {
      const model: IAutoMovieModel = createModel(strained);
      const { positions }: IAutoMovieMesh = meshOf(model);
      const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
      const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
      const solved: IAutoMovieRenderModelInstance = prepared.instantiate();
      const motion: IAutoMovieRenderModelMotion = createMotion(model);
      try {
        const rest: Float32Array[][] = drawn(solved);
        const play: ReturnType<typeof instance.prepareMotion> =
          instance.prepareMotion(motion);
        // The preparation solves its poses without drawing them.
        assert.deepEqual(drawn(instance), rest);
        let reach: number = 0;
        for (const second of SECONDS) {
          const sample: IAutoMovieMotionSample = motion.read(second);
          play(sample, second);
          solved.applySample(sample);
          const expected: Float32Array[][] = drawn(solved);
          reach = Math.max(reach, apart(expected, rest));
          assert.ok(apart(drawn(instance), expected) <= 0.005, `${second} s`);
          assert.deepEqual(
            Array.from(instance.model.bones.values(), (bone): number[] => bone.quaternion.toArray()),
            Array.from(solved.model.bones.values(), (bone): number[] => bone.quaternion.toArray()),
          );
        }
        assert.ok(reach > 0.01, `the contact moves ${reach} m`);
        // The keys at both ends and at the turn are the solved surfaces.
        play(motion.read(1), 1);
        solved.applySample(motion.read(1));
        assert.ok(apart(drawn(instance), drawn(solved)) < 1e-6);
        // Solving again leaves nothing of the prepared surface.
        for (const second of [0.8, 0]) {
          instance.applySample(motion.read(second));
          solved.applySample(motion.read(second));
          assert.deepEqual(drawn(instance), drawn(solved));
          play(motion.read(1.1), 1.1);
        }
        // A new shape solves its own contact.
        const wide = { positions: new Map([["tube", positions.map((x: number): number => 1.1 * x)]]) };
        instance.applyShape(wide);
        solved.applyShape(wide);
        play(motion.read(0.9), 0.9);
        solved.applySample(motion.read(0.9));
        assert.deepEqual(drawn(instance), drawn(solved));
        // Its keys are solved on that shape too, before and after it is drawn.
        const again: ReturnType<typeof instance.prepareMotion> =
          instance.prepareMotion(motion);
        for (const second of [1, 0]) {
          again(motion.read(second), second);
          solved.applySample(motion.read(second));
          assert.ok(apart(drawn(instance), drawn(solved)) < 1e-6, `${second} s`);
        }
      } finally {
        prepared.dispose(true);
      }
    },
  );
});
