import * as THREE from "three";

/**
 * A camera that sees a square of 90 degrees whatever the aspect of its picture is,
 * so six of them see the whole sphere.
 */
export class SquareCamera extends THREE.Camera {
  /** Near clip plane distance, metres. */
  public near: number = 0.1;

  /** Far clip plane distance, metres. */
  public far: number = 2000;

  /** Write the projection. three.js calls it when the depth is reversed. */
  public updateProjectionMatrix(): void {
    const { near, far }: SquareCamera = this;
    this.projectionMatrix.makePerspective(
      -near,
      near,
      near,
      -near,
      near,
      far,
      this.coordinateSystem,
      this.reversedDepth,
    );
    this.projectionMatrixInverse.copy(this.projectionMatrix).invert();
  }

  public override copy(source: this, recursive?: boolean): this {
    super.copy(source, recursive);
    this.near = source.near;
    this.far = source.far;
    return this;
  }
}
