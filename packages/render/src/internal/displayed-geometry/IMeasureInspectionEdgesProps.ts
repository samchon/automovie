import * as THREE from "three";

export interface IMeasureInspectionEdgesProps {
  /**
   * The mesh to read, drawn and with a position buffer.
   */
  mesh: THREE.Mesh;

  /**
   * The mesh's inspection path.
   */
  path: string;
}
