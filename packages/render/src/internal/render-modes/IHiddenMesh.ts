import type { RenderModeMesh } from "./RenderModeMesh";

/** One mesh a pass hid, and the visibility restored when the pass ends. */
export interface IHiddenMesh {
  /** Mesh hidden for the pass. */
  mesh: RenderModeMesh;

  /** Visibility the mesh had before the pass. */
  visible: boolean;
}
