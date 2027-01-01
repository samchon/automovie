import * as THREE from "three";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import type { IAutoMovieRenderSkinReadback } from "../../scene/skeletal/IAutoMovieRenderSkinReadback";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { isMorphRegionMesh } from "../scene-assembly/isMorphRegionMesh";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import type { ISkinReadbackPiece } from "./ISkinReadbackPiece";
import type { PosedSkinnedMesh } from "./PosedSkinnedMesh";
import { createSkinReadbackPiece } from "./createSkinReadbackPiece";
import { runDrawBindings } from "./runDrawBindings";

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
  // Visitors can start another read before giving back the current triples.
  const nested: Float32Array[] = [];
  let depth: number = 0;
  let sentinel: number = 0;
  let disposed: boolean = false;

  function readChannel(
    renderer: THREE.WebGLRenderer,
    mode: 0 | 1,
    visit: (part: string, mesh: THREE.SkinnedMesh, values: Float32Array) => void,
  ): void {
    if (disposed) throw new Error("Skin readback already disposed.");
    updateWorldPlacement(model.object, true);
    const previous: THREE.WebGLRenderTarget | null = renderer.getRenderTarget();
    const face: number = renderer.getActiveCubeFace();
    const level: number = renderer.getActiveMipmapLevel();
    const alpha: number = renderer.getClearAlpha();
    const clear: THREE.Color = new THREE.Color();
    renderer.getClearColor(clear);
    const auto: boolean = renderer.autoClear;
    const restore: (() => void)[] = [
      (): void => {
        renderer.setRenderTarget(previous, face, level);
      },
      (): void => {
        renderer.autoClear = auto;
      },
      (): void => {
        renderer.setClearColor(clear, alpha);
      },
    ];
    const slot: number = depth++;
    try {
      renderer.setRenderTarget(target);
      renderer.autoClear = false;
      renderer.setClearColor(0, 0);
      for (const { part, mesh, points, positions: output } of pieces) {
        const outLength: number = output.length;
        const positions: Float32Array = slot === 0
          ? output
          : (nested[slot - 1] ??= new Float32Array(count * 3)).subarray(0, outLength);
        if (outLength === 0) {
          visit(part, mesh, positions);
          continue;
        }
        points.geometry = mesh.geometry;
        points.morphTargetInfluences = mesh.morphTargetInfluences;
        runDrawBindings(renderer, points.material, mesh.geometry, mesh);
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
        for (let i: number = 0, j: number = 0; i < outLength; i += 3, j += 4) {
          if (pixels[j + 3] !== sentinel)
            throw new Error(`No skinning output for ${part} vertex ${i / 3}.`);
          positions[i] = pixels[j]!;
          positions[i + 1] = pixels[j + 1]!;
          positions[i + 2] = pixels[j + 2]!;
        }
        visit(part, mesh, positions);
      }
    } catch (error) {
      restoreRenderModeState(restore, { error });
    } finally {
      --depth;
    }
    restoreRenderModeState(restore);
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
      nested.length = 0;
      restoreRenderModeState([
        (): void => target.dispose(),
        ...pieces.map((piece): (() => void) => (): void => piece.points.material.dispose()),
      ]);
    },
  };
}

/** Largest exact consecutive integer in IEEE-754 binary32 (`2^24 - 1`). */
const MAX_READBACK_SENTINEL: number = 16777215;
