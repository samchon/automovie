import { Box3, Mesh } from "three";
import type { ICameraPixelRectangle } from "./ICameraPixelRectangle";

export interface IPreparedCameraSubject {
  meshes?: Mesh[];
  bounds?: Box3;
  readScreenBox?: true;
  screenBox?: ICameraPixelRectangle;
  /** Scene and camera world matrices are current for every target in this sample. */
  worldCurrent?: true;
}
