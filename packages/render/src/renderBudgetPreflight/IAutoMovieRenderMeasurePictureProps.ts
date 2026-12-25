import type * as THREE from "three";

import type { IAutoMovieRenderAllocations } from "./IAutoMovieRenderAllocations";

/** One picture to draw and measure. */
export interface IAutoMovieRenderMeasurePictureProps<Output> {
  /** The renderer that draws it. */
  readonly renderer: Pick<
    THREE.WebGLRenderer,
    "info" | "properties" | "renderBufferDirect"
  >;

  /** The scene whose objects and textures the owners are named by. */
  readonly scene: THREE.Scene;

  /** Record of the renderer's context; its memory is not measured without it. */
  readonly allocations?: IAutoMovieRenderAllocations;

  /** Draw the whole picture. */
  readonly draw: () => Output;
}
