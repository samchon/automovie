import type { ILandmarkScratch } from "./ILandmarkScratch";

/** Release every GPU resource a keypoint scratch holds, once. */
export function disposeLandmarkScratch(scratch: ILandmarkScratch): void {
  if (scratch.disposed) return;
  scratch.disposed = true;
  scratch.geometry?.dispose();
  scratch.geometry = undefined;
  scratch.xy = undefined;
  scratch.rgb = undefined;
  scratch.material?.dispose();
  scratch.material = undefined;
  scratch.scene = undefined;
  scratch.camera = undefined;
}
