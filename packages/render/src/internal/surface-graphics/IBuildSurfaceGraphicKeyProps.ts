import type {
  IAutoMovieFont,
  IAutoMovieSurfaceGraphic,
  IAutoMovieSurfaceGraphicLayerFeed,
} from "@automovie/interface";
import type * as THREE from "three";

import type { ISurfaceGraphicResource } from "./ISurfaceGraphicResource";
import type { ISurfaceGraphicSheet } from "./ISurfaceGraphicSheet";
import type { ISurfaceOutlineCell } from "./ISurfaceOutlineCell";
import type { ISurfaceOutlinePoint } from "./ISurfaceOutlinePoint";

/** What one surface graphic key is built from and where its meshes go. */
export interface IBuildSurfaceGraphicKeyProps {
  /**
   * The key's graphic.
   */
  graphic: IAutoMovieSurfaceGraphic;

  /** Source address of the authored graphic. */
  path: string;

  /**
   * Face width along the frame's `+X`, metres.
   */
  width: number;

  /**
   * Face depth along the frame's `Z`, metres.
   */
  depth: number;

  /**
   * The surface's outline in the frame's XZ plane, metres; absent, the whole
   * face rectangle.
   */
  outline?: readonly ISurfaceOutlinePoint[];

  /** The drawn surface under the face; absent, the face is a plane of its own. */
  relief?: readonly ISurfaceOutlineCell[];

  /** Additional matching crowd batches carrying the same face. */
  extraReliefs?: readonly (readonly ISurfaceOutlineCell[])[];

  /** World matrix of the graphic root at rest, for GPU-carried overlays. */
  rootWorld?: THREE.Matrix4;

  /** Receives each layer's geometry that lies on the `relief`. */
  sheets?: ISurfaceGraphicSheet[];

  /**
   * The decoded texture for an image layer's asset. Undefined leaves the layer out.
   */
  image: (asset: string) => THREE.Texture | undefined;

  /**
   * The decoded font for a text layer's explicit font id.
   */
  font: (id: string) => IAutoMovieFont | undefined;

  /**
   * Family name by font id of each shot font that the browser holds, for a text
   * whose letters it has to shape. Absent, it holds none.
   */
  families?: ReadonlyMap<string, string>;

  /**
   * The colour texture of a feed layer's own render target.
   */
  feed: (layer: IAutoMovieSurfaceGraphicLayerFeed) => THREE.Texture;

  /**
   * Receives each feed layer's mounted meshes (one per carrier or crowd batch),
   * in layer order.
   */
  feeds?: THREE.Mesh<THREE.BufferGeometry, THREE.Material>[][];

  /**
   * Receives every geometry, material and text picture made.
   */
  owned: ISurfaceGraphicResource[];
}
