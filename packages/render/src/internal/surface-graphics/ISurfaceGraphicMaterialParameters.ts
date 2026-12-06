import type * as THREE from "three";

/** The parameters every surface graphic material shares. */
export interface ISurfaceGraphicMaterialParameters {
  /** The linear colour, scaled by luminance for an emissive graphic. */
  color: THREE.Color;

  /** The caller's texture, or none. */
  map: THREE.Texture | null;

  /** The colour's alpha; opaque when it has none. */
  opacity: number;

  /** Every graphic blends by alpha. */
  transparent: true;

  /** Layers stack by render order, never by depth. */
  depthWrite: false;
}
