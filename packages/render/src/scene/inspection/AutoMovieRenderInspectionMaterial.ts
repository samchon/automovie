import type { IAutoMovieInspectionColorAssignment } from "@automovie/interface";
import type * as THREE from "three";

import { colorInspectionObjects } from "../../internal/diagnostic-overlays/colorInspectionObjects";
import type { IAutoMovieRenderPass } from "../viewer/IAutoMovieRenderPass";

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
    /** Id of the pass the picture is drawn in. */
    shade: string;
    /** The passes the subject adds; none when absent. */
    passes?: readonly IAutoMovieRenderPass[];
    /** Request colour assignments, last matching entry taking precedence. */
    color: readonly IAutoMovieInspectionColorAssignment[];
  }
  /**
   * Shade each mesh a request colour pattern matches and return the call that
   * gives each mesh its own material back. The last matching entry wins. The
   * pass makes the material, which keeps skinning, morphing, formation cycles
   * and dual-quaternion skin. A pass whose colours encode a quantity makes none,
   * so a mesh that would take a colour keeps that data and carries a fault until
   * the returned call.
   */
  export function colorObjects(
    props: AutoMovieRenderInspectionMaterial.IColorObjectsProps,
  ): () => void {
    return colorInspectionObjects(props);
  }
}
