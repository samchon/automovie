import type { IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

import { isSingularTransform } from "../displayed-geometry/isSingularTransform";
import type { VisitSkinInfluences } from "../skeletal-pose/VisitSkinInfluences";
import { prepareSkinInfluenceVisit } from "../skeletal-pose/prepareSkinInfluenceVisit";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import type { ISurfaceVertexAdapter } from "./ISurfaceVertexAdapter";
import { readSparseMorphLayout } from "./readSparseMorphLayout";

/**
 * Share one mesh's posed-point queries and inverse skin differential without
 * changing its bones or weights.
 */
export function createSurfaceVertexAdapter(
  mesh: THREE.Mesh,
): ISurfaceVertexAdapter {
  const point: THREE.Vector3 = new THREE.Vector3();
  const origin: THREE.Vector3 = new THREE.Vector3();
  const x: THREE.Vector3 = new THREE.Vector3();
  const y: THREE.Vector3 = new THREE.Vector3();
  const z: THREE.Vector3 = new THREE.Vector3();
  const inverse: THREE.Matrix3 = new THREE.Matrix3();
  const skinned: THREE.SkinnedMesh | null = isSkinnedMesh(mesh) ? mesh : null;
  return {
    point: (index: number): IAutoMovieVector3 => {
      mesh.getVertexPosition(index, point);
      return { x: point.x, y: point.y, z: point.z };
    },
    prepareDisplacement: (): ReturnType<
      ISurfaceVertexAdapter["prepareDisplacement"]
    > => {
      const weights: readonly number[] =
        mesh.geometry.morphTargetsRelative ||
        readSparseMorphLayout(mesh.geometry) !== undefined
          ? []
          : (mesh.morphTargetInfluences ?? []);
      const morph: number = weights.reduce(
        (rest: number, weight: number): number => rest - weight,
        1,
      );
      // Weights are drawn in 32 bits. Storing each and adding them up is wrong
      // by at most `(n + 1) u` times the sum of their sizes, so a rest within
      // that may be zero.
      const zeroSourceInfluence: boolean =
        Math.abs(morph) <=
        (weights.length === 0
          ? 0
          : (weights.length + 1) *
            (1 / 16777216) *
            weights.reduce(
              (sum: number, weight: number): number => sum + Math.abs(weight),
              1,
            ));
      // Vertices that follow one joint with full weight share its transform,
      // so the pose held by this closure inverts it once.
      const visit: VisitSkinInfluences | undefined =
        skinned === null
          ? undefined
          : prepareSkinInfluenceVisit(skinned.geometry);
      const rigid: Map<number, THREE.Matrix3> = new Map();
      return (index: number, value: IAutoMovieVector3): IAutoMovieVector3 => {
        point.set(value.x, value.y, value.z);
        if (skinned !== null) {
          const joint: number | undefined =
            visit === undefined ? undefined : readSoleJoint(visit, index);
          let solved: THREE.Matrix3 | undefined =
            joint === undefined ? undefined : rigid.get(joint);
          if (solved === undefined) {
            // Each fixed-weight skin is affine in its vertex position. These
            // basis images reuse the mesh's canonical linear or DQ blend.
            skinned.applyBoneTransform(index, origin.set(0, 0, 0));
            skinned.applyBoneTransform(index, x.set(1, 0, 0)).sub(origin);
            skinned.applyBoneTransform(index, y.set(0, 1, 0)).sub(origin);
            skinned.applyBoneTransform(index, z.set(0, 0, 1)).sub(origin);
            inverse.set(x.x, y.x, z.x, x.y, y.y, z.y, x.z, y.z, z.z);
            if (isSingularTransform(inverse))
              throw new Error("Cannot compress a singular surface skin");
            solved = inverse.invert();
            if (joint !== undefined) rigid.set(joint, solved.clone());
          }
          point.applyMatrix3(solved);
        }
        if (zeroSourceInfluence)
          throw new Error(
            "Cannot compress a surface with zero source-position influence",
          );
        return { x: point.x / morph, y: point.y / morph, z: point.z / morph };
      };
    },
  };
}

/** The joint a vertex follows alone with full weight, if it does. */
function readSoleJoint(
  visit: VisitSkinInfluences,
  vertex: number,
): number | undefined {
  let count: number = 0;
  let sole: number = 0;
  let full: boolean = false;
  visit(vertex, (joint: number, weight: number): void => {
    ++count;
    sole = joint;
    full = weight === 1;
  });
  return count === 1 && full ? sole : undefined;
}
