import type * as THREE from "three";

/**
 * One leaf kind's turn in one wind, bound to its mesh: the uniform cells every
 * material drawing it shares, so a pass that swaps its material turns it alike.
 */
export interface ILeafFlutter {
  /** The program's uniform cells; only the gusts' phases change by frame. */
  readonly uniforms: {
    readonly automovieLeafMean: THREE.IUniform<THREE.Vector3>;
    readonly automovieLeafDirection: THREE.IUniform<THREE.Vector3>;
    readonly automovieLeafShear: THREE.IUniform<THREE.Vector2>;
    readonly automovieLeafSlope: THREE.IUniform<number>;
    readonly automovieLeafLength: THREE.IUniform<number>;
    readonly automovieLeafGusts: THREE.IUniform<THREE.Vector3[]>;
  };

}
