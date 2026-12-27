import type * as THREE from "three";

import { STRAND_OFFSET } from "../../internal/strand-coverage/STRAND_OFFSET";
import { bindStrands } from "../../internal/strand-coverage/bindStrands";
import { drawWithStrands } from "../../internal/strand-coverage/drawWithStrands";
import type { IAutoMovieRenderStrandsObject } from "./IAutoMovieRenderStrandsObject";

/** Public operations for meshes of thin strands that state how far each corner is from its centre line. */
export namespace AutoMovieRenderStrands {
  /**
   * The name of the vertex attribute that every geometry of a bound mesh needs:
   * three numbers a corner, its position less the nearest point of its strand's
   * centre line. Two corners of a ribbon have opposite offsets.
   */
  export const OFFSET: typeof STRAND_OFFSET = STRAND_OFFSET;

  /**
   * Draw a mesh of strands without grains or gaps at any distance.
   *
   * A piece of a strand under half a pixel wide is drawn half a pixel wide and
   * blended by its true share of that width. A wider piece draws as before. The
   * pixel is that of the raster being drawn, so stills, film frames and several
   * cameras need no setting.
   *
   * Only the beauty picture changes. Guide passes, masks, shadows, picks,
   * collision and visibility checks read the mesh as it was built. Thin pieces
   * write no depth and blend in the order of their triangles. The mesh may be
   * skinned, instanced or morphed, and its geometry and material may be
   * replaced at any time. Every drawing function of this package applies the
   * rule; a host that calls `renderer.render` itself wraps it in `draw`.
   */
  export function bind(mesh: THREE.Mesh): IAutoMovieRenderStrandsObject {
    return bindStrands(mesh);
  }

  /** Run a host's own beauty draw of a scene with its bound strands applied. */
  export function draw(scene: THREE.Scene, render: () => void): void {
    drawWithStrands(scene, render);
  }
}
