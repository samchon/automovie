import { AutoMovieGeometryMath } from "@automovie/geometry";
import * as THREE from "three";

/**
 * A perspective camera whose frame is moved over the plane of its picture, as a
 * shift lens does. Its aspect, its zoom and a window of it work as with any other.
 */
export class ShiftedCamera extends THREE.PerspectiveCamera {
  /** Toward the camera's right, as a share of the whole picture's height. */
  public shiftX: number = 0;

  /** Toward the camera's up, as a share of the whole picture's height. */
  public shiftY: number = 0;

  public override updateProjectionMatrix(): void {
    super.updateProjectionMatrix();
    // The picture's height at a depth of one.
    const height: number =
      (2 *
        AutoMovieGeometryMath.tan(THREE.MathUtils.degToRad(this.fov) / 2)) /
        this.zoom;
    const elements: number[] = this.projectionMatrix.elements;
    elements[8] = elements[8]! + this.shiftX * height * elements[0]!;
    elements[9] = elements[9]! + this.shiftY * height * elements[5]!;
    this.projectionMatrixInverse.copy(this.projectionMatrix).invert();
  }

  public override copy(source: this, recursive?: boolean): this {
    super.copy(source, recursive);
    this.shiftX = source.shiftX;
    this.shiftY = source.shiftY;
    return this;
  }
}
