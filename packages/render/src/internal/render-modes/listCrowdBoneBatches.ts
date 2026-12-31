import { AutoMovieGeometryMath } from "@automovie/geometry";
import * as THREE from "three";

import type { IAutoMovieRenderFormationClip } from "../../scene/formation/IAutoMovieRenderFormationClip";
import type { IFormationClipBone } from "../formation-instancing/IFormationClipBone";
import { readBoundFormationClip } from "../formation-instancing/readBoundFormationClip";
import { sampleFormationClipMatrix } from "../formation-instancing/sampleFormationClipMatrix";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";

/**
 * Build one `THREE.LineSegments` overlay per GPU-posed crowd batch in `scene`
 * whose baked formation clip carries bone segments.
 *
 * Each update evaluates every visible member's clip matrices by the same
 * advance/phase/turn law as `CYCLE_PARS` and writes all bone segments into one
 * draw call per batch.
 */
export function listCrowdBoneBatches(
  scene: THREE.Scene,
  material: THREE.LineBasicMaterial,
  priorVisibility: ReadonlyMap<THREE.Object3D, boolean>,
): readonly {
  readonly lines: THREE.LineSegments;
  readonly update: () => void;
}[] {
  const batches: {
    readonly lines: THREE.LineSegments;
    readonly update: () => void;
  }[] = [];

  scene.traverse((object: THREE.Object3D): void => {
    if (!isInstancedMesh(object)) return;
    const mesh: THREE.InstancedMesh = object;
    const foundClip: IAutoMovieRenderFormationClip | null =
      readBoundFormationClip(mesh);
    if (foundClip === null) return;
    const clip: IAutoMovieRenderFormationClip = foundClip;
    const foundBones: readonly IFormationClipBone[] | undefined = clip.bones;
    if (foundBones === undefined || foundBones.length === 0) return;
    const bones: readonly IFormationClipBone[] = foundBones;

    const capacity: number = mesh.instanceMatrix.count * bones.length * 2;
    const positions: Float32Array<ArrayBuffer> = new Float32Array(capacity * 3);
    const attribute: THREE.BufferAttribute = new THREE.BufferAttribute(
      positions,
      3,
    );
    attribute.setUsage(THREE.DynamicDrawUsage);
    attribute.onUpload((): void => {
      attribute.clearUpdateRanges();
    });
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", attribute);
    geometry.setDrawRange(0, 0);
    const lines: THREE.LineSegments = new THREE.LineSegments(geometry, material);
    lines.frustumCulled = false;

    const instMatrix: THREE.Matrix4 = new THREE.Matrix4();
    const worldInst: THREE.Matrix4 = new THREE.Matrix4();
    const startPoint: THREE.Vector3 = new THREE.Vector3();
    const endPoint: THREE.Vector3 = new THREE.Vector3();
    const rowCache: Map<number, THREE.Matrix4> = new Map();

    function isShown(): boolean {
      const ownShown: boolean =
        mesh.visible || priorVisibility.get(mesh) === true;
      if (!ownShown) return false;
      for (
        let cursor: THREE.Object3D | null = mesh.parent;
        cursor !== null && cursor !== scene;
        cursor = cursor.parent
      )
        if (!cursor.visible) return false;
      return true;
    }

    function update(): void {
      if (!isShown() || mesh.count === 0) {
        lines.visible = false;
        geometry.setDrawRange(0, 0);
        return;
      }
      const { active, uniforms }: IAutoMovieRenderFormationClip = clip;
      const advance: number = uniforms.automovieCycleAdvance.value;
      const turn: number = uniforms.automovieCycleTurn.value;
      const once: boolean = active.once;
      const phaseAttr:
        | THREE.BufferAttribute
        | THREE.InterleavedBufferAttribute
        | undefined = mesh.geometry.getAttribute("automoviePhase");
      let vertex: number = 0;

      for (let member: number = 0; member < mesh.count; ++member) {
        mesh.getMatrixAt(member, instMatrix);
        const e: number[] = instMatrix.elements;
        // Removed members are hidden with zero scale.
        if (e[0]! * e[0]! + e[1]! * e[1]! + e[2]! * (e[2]!) === 0) continue;
        const radius: number = AutoMovieGeometryMath.hypot(e[12]!, e[14]!);
        const phase: number =
          phaseAttr === undefined ? 0 : phaseAttr.getX(member);
        const position: number = once ? advance : phase + advance + radius * turn;
        worldInst.multiplyMatrices(mesh.matrixWorld, instMatrix);
        rowCache.clear();
        for (const { parent, child, from, to } of bones) {
          let parentMat: THREE.Matrix4 | undefined = rowCache.get(parent);
          if (parentMat === undefined) {
            parentMat = sampleFormationClipMatrix(clip, parent, position, active);
            rowCache.set(parent, parentMat);
          }
          let childMat: THREE.Matrix4 | undefined = rowCache.get(child);
          if (childMat === undefined) {
            childMat = sampleFormationClipMatrix(clip, child, position, active);
            rowCache.set(child, childMat);
          }
          startPoint
            .set(from[0], from[1], from[2])
            .applyMatrix4(parentMat)
            .applyMatrix4(worldInst);
          endPoint
            .set(to[0], to[1], to[2])
            .applyMatrix4(childMat)
            .applyMatrix4(worldInst);
          const out: number = vertex * 3;
          positions[out] = startPoint.x;
          positions[out + 1] = startPoint.y;
          positions[out + 2] = startPoint.z;
          positions[out + 3] = endPoint.x;
          positions[out + 4] = endPoint.y;
          positions[out + 5] = endPoint.z;
          vertex += 2;
        }
      }

      geometry.setDrawRange(0, vertex);
      lines.visible = vertex > 0;
      if (vertex > 0) {
        attribute.clearUpdateRanges();
        attribute.addUpdateRange(0, vertex * 3);
        attribute.needsUpdate = true;
      }
    }

    batches.push({ lines, update });
  });

  return batches;
}
