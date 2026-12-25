import * as THREE from "three";

import type { AutoMovieRenderCapture } from "../../capture/AutoMovieRenderCapture";
import { isDrawn } from "../three-kinds/isDrawn";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";

/**
 * Where the drawn objects of a placed scene stand on the picture, in parts of
 * its height from the centre: a skin by its joints, a set of copies by the
 * centre of each, everything else by the eight corners of its box. Points
 * outside the picture lie on its edge, so only a way that can be seen counts.
 * The scene's matrices must be current; nothing is drawn.
 */
export function readPicturePoints(
  scene: THREE.Object3D,
  camera: THREE.Camera,
  aspect: number,
): AutoMovieRenderCapture.IPicturePoints {
  const toClip: THREE.Matrix4 = new THREE.Matrix4().multiplyMatrices(
    camera.projectionMatrix,
    camera.matrixWorldInverse,
  );
  const clip: THREE.Vector4 = new THREE.Vector4();
  function place(point: THREE.Vector3): [number, number] {
    clip.set(point.x, point.y, point.z, 1).applyMatrix4(toClip);
    // A point beside or behind the eye keeps its side and lands on the edge.
    const w: number = Math.max(clip.w, Number.MIN_VALUE);
    return [
      (THREE.MathUtils.clamp(clip.x / w, -1, 1) * aspect) / 2,
      THREE.MathUtils.clamp(clip.y / w, -1, 1) / 2,
    ];
  }
  const objects: Map<string, [number, number][]> = new Map<
    string,
    [number, number][]
  >();
  const point: THREE.Vector3 = new THREE.Vector3();
  const matrix: THREE.Matrix4 = new THREE.Matrix4();
  scene.traverseVisible((object: THREE.Object3D): void => {
    if (!isDrawn(object)) return;
    if (isSkinnedMesh(object)) {
      objects.set(
        object.uuid,
        object.skeleton.bones.map((bone: THREE.Bone): [number, number] =>
          place(point.setFromMatrixPosition(bone.matrixWorld)),
        ),
      );
      return;
    }
    const { geometry }: { geometry: THREE.BufferGeometry } = object;
    if (geometry.boundingBox === null) geometry.computeBoundingBox();
    const box: THREE.Box3 = geometry.boundingBox!;
    if (box.isEmpty()) return;
    if (isInstancedMesh(object)) {
      const centre: THREE.Vector3 = box.getCenter(new THREE.Vector3());
      objects.set(
        object.uuid,
        Array.from(
          { length: object.count },
          (_: unknown, index: number): [number, number] => {
            object.getMatrixAt(index, matrix);
            return place(
              point
                .copy(centre)
                .applyMatrix4(matrix)
                .applyMatrix4(object.matrixWorld),
            );
          },
        ),
      );
      return;
    }
    objects.set(
      object.uuid,
      Array.from({ length: 8 }, (
        _: unknown,
        corner: number,
      ): [number, number] =>
        place(
          point
            .set(
              corner & 1 ? box.max.x : box.min.x,
              corner & 2 ? box.max.y : box.min.y,
              corner & 4 ? box.max.z : box.min.z,
            )
            .applyMatrix4(object.matrixWorld),
        ),
      ),
    );
  });
  return objects;
}
