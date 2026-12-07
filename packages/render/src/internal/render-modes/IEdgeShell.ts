import type { RenderModeMesh } from "./RenderModeMesh";

/** One mesh of the outline pass and the inverted-hull shell that follows it. */
export interface IEdgeShell {
  /** Mesh the shell outlines, drawn with the black fill during the pass. */
  mesh: RenderModeMesh;

  /** Shallow clone under the mesh's parent, drawn with the shell material. */
  shell: RenderModeMesh;
}
