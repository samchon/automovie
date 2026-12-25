import type * as THREE from "three";

/**
 * One leaf kind's turn in one wind, bound to its mesh: the uniform cells every
 * material drawing it shares, so a pass that swaps its material turns it alike.
 */
export interface IWindBend {
  /** The program's uniform cells; only the gusts' phases change by frame. */
  readonly uniforms: {
    readonly automovieBendMean: THREE.IUniform<THREE.Vector3>;
    readonly automovieBendDirection: THREE.IUniform<THREE.Vector3>;
    readonly automovieBendShear: THREE.IUniform<THREE.Vector2>;
    readonly automovieBendSlope: THREE.IUniform<number>;
    readonly automovieBendLength: THREE.IUniform<number>;
    readonly automovieBendGusts: THREE.IUniform<THREE.Vector3[]>;
  };

}
