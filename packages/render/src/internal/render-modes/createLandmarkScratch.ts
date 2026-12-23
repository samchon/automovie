import type { ILandmarkScratch } from "./ILandmarkScratch";

/** Open an empty keypoint scratch; GPU objects appear at the first draw. */
export function createLandmarkScratch(): ILandmarkScratch {
  return {
    geometry: undefined,
    xy: undefined,
    rgb: undefined,
    material: undefined,
    scene: undefined,
    camera: undefined,
    disposed: false,
  };
}
