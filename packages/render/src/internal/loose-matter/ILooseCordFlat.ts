import type * as THREE from "three";

/** Flat cross section of a strap, belt or ribbon carried along a loose cord. */
export interface ILooseCordFlat {
  /** Half of the thickness through the flat side, metres. */
  readonly halfThickness: number;

  /** Half of the width across the flat face, metres. */
  readonly halfWidth: number;

  /**
   * Direction out of the flat side of the piece joining `from` and `to`, in the same axes
   * as the rest places passed to {@link looseCord}.
   */
  readonly outOf: (from: number, to: number) => THREE.Vector3;
}
