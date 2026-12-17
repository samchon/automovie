import type { IAutoMovieDetailedMeshRayCaster } from "@automovie/interface";
import * as THREE from "three";

import type { IDrawnMaterialRange } from "../camera-inspection/IDrawnMaterialRange";

/**
 * One mesh's posed world triangles and their ray index.
 */
export interface IInspectionSurface {
  /**
   * The mesh.
   */
  object: THREE.Mesh;

  /**
   * Its inspection path.
   */
  path: string;

  /**
   * Name of the scene's direct child it belongs to: the scene node id of a
   * built scene, empty when unnamed.
   */
  node: string;

  /**
   * The index ranges the triangles were read from, in triangle order.
   */
  ranges: readonly IDrawnMaterialRange[];

  /**
   * World metres, nine per triangle in triangle order.
   */
  positions: number[];

  /**
   * The mesh's own vertex index of each triangle corner, three per triangle.
   */
  vertices: number[];

  /**
   * The material each triangle is drawn with.
   */
  materials: THREE.Material[];

  /**
   * Whether the world matrix mirrors, which swaps the side a triangle shows.
   */
  mirrored: boolean;

  /**
   * Ray queries over `positions`, whose triangle ordinals index the arrays
   * above.
   */
  caster: IAutoMovieDetailedMeshRayCaster;
}
