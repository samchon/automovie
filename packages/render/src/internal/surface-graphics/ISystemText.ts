import type * as THREE from "three";

/** A text the browser set, drawn at each size a view asks for. */
export interface ISystemText {
  /** The picture whose longer side has this many texels, drawn at its first use. */
  readonly at: (edge: number) => THREE.CanvasTexture<OffscreenCanvas>;

  /** Release every picture. */
  readonly dispose: () => void;
}
