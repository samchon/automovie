import type * as THREE from "three";

/** The original surface and the changes a temporary draw may make to it. */
export interface IInspectedSurface {
  readonly mask: number;
  readonly source: THREE.Mesh["material"];
  readonly drawn: THREE.Mesh["material"];
  readonly masked: boolean;
  /** For split strands, the visible material at each slot or null for a hidden slot. */
  readonly visible: boolean | readonly (THREE.Material | null)[];
}
