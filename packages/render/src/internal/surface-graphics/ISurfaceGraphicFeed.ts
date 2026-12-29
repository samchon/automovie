import type * as THREE from "three";

import type { IFilmResponseStage } from "../film-compositing/IFilmResponseStage";

/**
 * One feed layer's render target, its stand-in material and its mounted meshes.
 */
export interface ISurfaceGraphicFeed {
  /**
   * The target the camera's view is drawn into.
   */
  target: THREE.WebGLRenderTarget;

  /**
   * The graphic's background, shown in place of the feed inside any feed.
   */
  standIn: THREE.Material;

  /**
   * Id of the camera the feed shows.
   */
  camera: string;

  /**
   * Every mounted mesh drawing this feed layer (one per carrier or crowd batch),
   * each wearing one material at a time.
   */
  meshes: THREE.Mesh<THREE.BufferGeometry, THREE.Material>[];

  /**
   * The original live feed material for each mesh in `meshes`, restored when
   * returning to depth 0 after a depth >= 1 background-only pass.
   */
  liveMaterials?: THREE.Material[];

  /**
   * The key group holding the meshes, visible while its key is in force.
   */
  group: THREE.Group;

  /**
   * The film response stage the feed draws through, made on its first use.
   */
  stage: IFilmResponseStage | null;
}
