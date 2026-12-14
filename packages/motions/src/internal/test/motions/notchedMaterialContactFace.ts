import type { IHumanMaterialContactFace } from "../../material-contact/geometry/IHumanMaterialContactFace";

/**
 * A half-turned L-shaped face whose missing corner lies inside its bounding
 * box: the face frame is turned 180 degrees about +Z, then moved to (10, 20, 30).
 */
export const notchedMaterialContactFace: IHumanMaterialContactFace = {
  frame: {
    position: { x: 10, y: 20, z: 30 },
    rotation: { x: 0, y: 0, z: 1, w: 0 },
  },
  outline: [
    { x: 0, y: 0, z: 0 },
    { x: 2, y: 0, z: 0 },
    { x: 2, y: 0, z: 1 },
    { x: 1, y: 0, z: 1 },
    { x: 1, y: 0, z: 2 },
    { x: 0, y: 0, z: 2 },
  ],
};
