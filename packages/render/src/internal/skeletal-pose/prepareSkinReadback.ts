import * as THREE from "three";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import type { IAutoMovieRenderSkinReadback } from "../../scene/skeletal/IAutoMovieRenderSkinReadback";
import { isMorphRegionMesh } from "../scene-assembly/isMorphRegionMesh";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import type { ISkinReadbackPiece } from "./ISkinReadbackPiece";
import type { ISparseMorphUniforms } from "./ISparseMorphUniforms";
import type { PosedSkinnedMesh } from "./PosedSkinnedMesh";
import { createSkinReadbackPiece } from "./createSkinReadbackPiece";
import { readSparseMorphUniforms } from "./readSparseMorphUniforms";
import { syncSparseMorphUniforms } from "./syncSparseMorphUniforms";

/** Share one floating-point draw target across all skinning inspections. */
export function prepareSkinReadback(
  model: IAutoMovieRenderModelObject,
): IAutoMovieRenderSkinReadback {
  const meshes: [string, PosedSkinnedMesh][] = [];
  for (const [part, object] of model.parts) {
    if (!isAutoMovieSkinnedMesh(object)) continue;
    meshes.push([part, object]);
    for (const child of object.children)
      if (isMorphRegionMesh(child)) meshes.push([part, child]);
  }
  let count: number = 1;
  for (const [, mesh] of meshes)
    count = Math.max(count, mesh.geometry.getAttribute("position").count);
  const side: number = Math.ceil(Math.sqrt(count));
  const pieces: ISkinReadbackPiece[] = meshes.map(
    ([part, mesh]: [string, PosedSkinnedMesh]): ISkinReadbackPiece =>
      createSkinReadbackPiece(part, mesh, side),
  );
  const target: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(
    side,
    side,
    {
      type: THREE.FloatType,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthBuffer: false,
    },
  );
  const pixels: Float32Array = new Float32Array(side * side * 4);
  const camera: THREE.Camera = new THREE.Camera();
  const clear: THREE.Color = new THREE.Color();
  let sentinel: number = 0;
  let disposed: boolean = false;

  function readChannel(
    renderer: THREE.WebGLRenderer,
    mode: 0 | 1,
    visit: (part: string, mesh: THREE.SkinnedMesh, values: Float32Array) => void,
  ): void {
    if (disposed) throw new Error("Skin readback already disposed.");
    model.object.updateWorldMatrix(true, false);
    model.object.updateMatrixWorld(true);
    const previous: THREE.WebGLRenderTarget | null = renderer.getRenderTarget();
    const face: number = renderer.getActiveCubeFace();
    const level: number = renderer.getActiveMipmapLevel();
    const alpha: number = renderer.getClearAlpha();
    renderer.getClearColor(clear);
    const auto: boolean = renderer.autoClear;
    try {
      renderer.setRenderTarget(target);
      renderer.autoClear = false;
      renderer.setClearColor(0, 0);
      for (const { part, mesh, points, positions } of pieces) {
        const outLength: number = positions.length;
        if (outLength === 0) {
          visit(part, mesh, positions);
          continue;
        }
        points.geometry = mesh.geometry;
        points.morphTargetInfluences = mesh.morphTargetInfluences;
        const sparseUniforms: ISparseMorphUniforms | undefined =
          readSparseMorphUniforms(points.material);
        if (sparseUniforms !== undefined)
          syncSparseMorphUniforms(
            sparseUniforms,
            mesh.geometry,
            mesh.morphTargetInfluences,
          );
        // Advance the expected alpha sentinel per piece so stale buffer
        // contents from an earlier piece or a failed readback can never pass
        // without zeroing the full float32 readback buffer on every piece.
        sentinel += 1;
        if (sentinel > MAX_READBACK_SENTINEL) {
          pixels.fill(0);
          sentinel = 1;
        }
        points.material.uniforms.sentinel!.value = sentinel;
        points.material.uniforms.readMode!.value = mode;
        points.material.uniformsNeedUpdate = true;
        renderer.clear(true, false, false);
        renderer.render(points, camera);
        const vertexCount: number = outLength / 3;
        const rows: number = Math.ceil(vertexCount / side);
        const width: number = rows === 1 ? vertexCount : side;
        renderer.readRenderTargetPixels(target, 0, 0, width, rows, pixels);
        const unrollEnd: number = outLength - (outLength % 12);
        let i: number = 0;
        let j: number = 0;
        for (; i < unrollEnd; i += 12, j += 16) {
          if (
            pixels[j + 3] !== sentinel ||
            pixels[j + 7] !== sentinel ||
            pixels[j + 11] !== sentinel ||
            pixels[j + 15] !== sentinel
          ) {
            const bad: number =
              pixels[j + 3] !== sentinel
                ? 0
                : pixels[j + 7] !== sentinel
                  ? 1
                  : pixels[j + 11] !== sentinel
                    ? 2
                    : 3;
            throw new Error(
              `No skinning output for ${part} vertex ${i / 3 + bad}.`,
            );
          }
          positions[i] = pixels[j]!;
          positions[i + 1] = pixels[j + 1]!;
          positions[i + 2] = pixels[j + 2]!;
          positions[i + 3] = pixels[j + 4]!;
          positions[i + 4] = pixels[j + 5]!;
          positions[i + 5] = pixels[j + 6]!;
          positions[i + 6] = pixels[j + 8]!;
          positions[i + 7] = pixels[j + 9]!;
          positions[i + 8] = pixels[j + 10]!;
          positions[i + 9] = pixels[j + 12]!;
          positions[i + 10] = pixels[j + 13]!;
          positions[i + 11] = pixels[j + 14]!;
        }
        for (; i < outLength; i += 3, j += 4) {
          if (pixels[j + 3] !== sentinel)
            throw new Error(`No skinning output for ${part} vertex ${i / 3}.`);
          positions[i] = pixels[j]!;
          positions[i + 1] = pixels[j + 1]!;
          positions[i + 2] = pixels[j + 2]!;
        }
        visit(part, mesh, positions);
      }
    } finally {
      renderer.setRenderTarget(previous, face, level);
      renderer.autoClear = auto;
      renderer.setClearColor(clear, alpha);
    }
  }

  return {
    read(
      renderer: THREE.WebGLRenderer,
      visit: (
        part: string,
        mesh: THREE.SkinnedMesh,
        positions: Float32Array,
      ) => void,
    ): void {
      readChannel(renderer, 0, visit);
    },
    readNormals(
      renderer: THREE.WebGLRenderer,
      visit: (
        part: string,
        mesh: THREE.SkinnedMesh,
        normals: Float32Array,
      ) => void,
    ): void {
      readChannel(renderer, 1, visit);
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      target.dispose();
      for (const piece of pieces) piece.points.material.dispose();
    },
  };
}

/** Largest exact consecutive integer in IEEE-754 binary32 (`2^24 - 1`). */
const MAX_READBACK_SENTINEL: number = 16777215;
