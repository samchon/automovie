import { Box3, Mesh } from "three";

export interface IPreparedCameraSubject {
  meshes?: Mesh[];
  bounds?: Box3;
}
