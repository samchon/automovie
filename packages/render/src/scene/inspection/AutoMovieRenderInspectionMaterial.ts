import type {
  AutoMovieInspectionShade,
  IAutoMovieInspectionColorAssignment,
} from "@automovie/interface";
import type * as THREE from "three";

import { colorInspectionObjects } from "../../internal/diagnostic-overlays/colorInspectionObjects";

/** Public operations for Auto Movie Render Inspection Material. */
export namespace AutoMovieRenderInspectionMaterial {
  /** Named input contract for colouring selected inspection meshes. */
  /** One drawn mesh and its inspection path. */
  export interface IColorObjectsMesh {
    /** Mesh to recolour. */
    mesh: THREE.Mesh;
    /** Path matched by request colour patterns. */
    path: string;
    /**
     * The mesh's stable identity path, which colour patterns also match: its
     * path read with the model and part ids that display names replaced. Absent
     * when it equals `path`.
     */
    identity?: string;
  }
  /** Request colour assignments and their drawn meshes. */
  export interface IColorObjectsProps {
    /** Drawn meshes and their inspection paths. */
    meshes: readonly IColorObjectsMesh[];
    /** Shade currently used to draw the picture. */
    shade: AutoMovieInspectionShade;
    /** Request colour assignments, last matching entry taking precedence. */
    color: readonly IAutoMovieInspectionColorAssignment[];
  }
  /**
   * Shade each mesh a request colour pattern matches and return the call that
   * gives each mesh its own material back. The last matching entry wins. Beauty
   * uses an unlit colour; clay uses the colour lit as clay. Both preserve
   * skinning, morphing, formation cycles and dual-quaternion skin. Other shades
   * encode quantities, so a colour match throws rather than hiding that data.
   */
  export function colorObjects(
    props: AutoMovieRenderInspectionMaterial.IColorObjectsProps,
  ): () => void {
    return colorInspectionObjects(props);
  }
}
