import * as THREE from "three";
import { AutoMovieRenderThreeKind } from "../../scene/AutoMovieRenderThreeKind";
import type { IAutoMovieRenderViewerSubjectBounds } from "../../scene/IAutoMovieRenderViewerSubjectBounds";

/**
 * Measure the world-space bounds of what the scene currently draws.
 *
 * Visible objects on an active layer contribute their posed geometry; screen
 * space inspection lines contribute their segment ends. Sprites and batched
 * meshes do not contribute. World matrices are updated before measurement. An
 * empty result means nothing measurable draws.
 *
 * @param root The scene object whose drawn descendants are measured.
 * @returns The finite world-space bounds, or null when nothing measured
 *   draws.
 */
export function measureInspectionBounds(
  root: THREE.Object3D,
): IAutoMovieRenderViewerSubjectBounds | null {
  root.updateWorldMatrix(true, true);
  const box: THREE.Box3 = new THREE.Box3();
  const point: THREE.Vector3 = new THREE.Vector3();
  function include(matrix: THREE.Matrix4): void {
    point.applyMatrix4(matrix);
    box.expandByPoint(point);
  }

  root.traverseVisible((object: THREE.Object3D): void => {
    if (object.layers.mask === 0) return;

    // A screen-space line is a mesh of one widened quad per segment; its segments are its two instanced end attributes.
    if (AutoMovieRenderThreeKind.isLineSegments2(object)) {
      const geometry: THREE.BufferGeometry = object.geometry;
      for (const end of ["instanceStart", "instanceEnd"])
        if (geometry.hasAttribute(end)) {
          const ends: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
            geometry.getAttribute(end);
          for (let i: number = 0; i < ends.count; i++) {
            point.fromBufferAttribute(ends, i);
            include(object.matrixWorld);
          }
        }
      return;
    }
    if (AutoMovieRenderThreeKind.isMesh(object)) {
      if (AutoMovieRenderThreeKind.isBatchedMesh(object)) return;
      if (!object.geometry.hasAttribute("position")) return;
      const count: number = object.geometry.getAttribute("position").count;
      if (!AutoMovieRenderThreeKind.isInstancedMesh(object)) {
        for (let i: number = 0; i < count; i++) {
          object.getVertexPosition(i, point);
          include(object.matrixWorld);
        }
        return;
      }

      // The posed box in the mesh's space, then its eight corners under every instance.
      const local: THREE.Box3 = new THREE.Box3();
      for (let i: number = 0; i < count; i++) {
        object.getVertexPosition(i, point);
        local.expandByPoint(point);
      }
      if (local.isEmpty()) return;
      const placement: THREE.Matrix4 = new THREE.Matrix4();
      for (let n: number = 0; n < object.count; n++) {
        object.getMatrixAt(n, placement);
        placement.premultiply(object.matrixWorld);
        for (let corner: number = 0; corner < 8; corner++) {
          point.set(
            (corner & 1) === 0 ? local.min.x : local.max.x,
            (corner & 2) === 0 ? local.min.y : local.max.y,
            (corner & 4) === 0 ? local.min.z : local.max.z,
          );
          include(placement);
        }
      }
    } else if (
      AutoMovieRenderThreeKind.isLine(object) ||
      AutoMovieRenderThreeKind.isPoints(object)
    ) {
      if (!object.geometry.hasAttribute("position")) return;
      const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
        object.geometry.getAttribute("position");
      for (let i: number = 0; i < position.count; i++) {
        point.fromBufferAttribute(position, i);
        include(object.matrixWorld);
      }
    }
  });

  if (box.isEmpty()) return null;
  return {
    min: { x: box.min.x, y: box.min.y, z: box.min.z },
    max: { x: box.max.x, y: box.max.y, z: box.max.z },
  };
}
