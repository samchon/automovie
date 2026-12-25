import type { IAutoMovieRenderSkinReadback } from "@automovie/render";
import * as THREE from "three";

/**
 * The largest distance in metres between the skin that the GPU draws and the
 * same skin on the CPU.
 *
 * @param references The mesh that each drawn piece is compared with, in the
 *   order of the pieces. Absent, a piece is compared with itself.
 */
export function farthestOnGpu(
  renderer: THREE.WebGLRenderer,
  reader: IAutoMovieRenderSkinReadback,
  references?: readonly THREE.SkinnedMesh[],
): farthestOnGpu.IFarthest {
  const gpu: THREE.Vector3 = new THREE.Vector3();
  const cpu: THREE.Vector3 = new THREE.Vector3();
  let pieces: number = 0;
  let metres: number = 0;
  reader.read(
    renderer,
    (_id: string, piece: THREE.SkinnedMesh, xyz: Float32Array): void => {
      const reference: THREE.SkinnedMesh = references?.[pieces] ?? piece;
      ++pieces;
      for (let i: number = 0; i < xyz.length / 3; ++i) {
        gpu.fromArray(xyz, 3 * i);
        reference.getVertexPosition(i, cpu);
        metres = Math.max(metres, gpu.distanceTo(cpu));
      }
    },
  );
  return { pieces, metres };
}

/** What {@link farthestOnGpu} gives. */
export declare namespace farthestOnGpu {
  /** The comparison of all drawn pieces. */
  export interface IFarthest {
    /** Number of the drawn pieces. */
    readonly pieces: number;

    /** The largest distance of a vertex. */
    readonly metres: number;
  }
}
