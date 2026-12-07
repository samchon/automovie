import * as THREE from "three";

/**
 * A piecewise straight path with one uniformly indexed parameter per particle.
 */
export class ParticlePath extends THREE.Curve<THREE.Vector3> {
  private readonly start: THREE.Vector3 = new THREE.Vector3();
  private readonly end: THREE.Vector3 = new THREE.Vector3();

  /**
   * At least two points, with each consecutive pair distinct.
   */
  public constructor(
    private readonly points: readonly number[],
    private readonly segments: number,
  ) {
    super();
  }

  /**
   * Interpolate between the adjacent particle indices around this parameter.
   */
  public override getPoint(
    t: number,
    target: THREE.Vector3 = new THREE.Vector3(),
  ): THREE.Vector3 {
    const scaled: number = t * this.segments;
    const from: number = Math.min(this.segments - 1, Math.floor(scaled));
    const offset: number = from * 3;
    return target.lerpVectors(
      this.start.fromArray(this.points, offset),
      this.end.fromArray(this.points, offset + 3),
      scaled - from,
    );
  }

  /**
   * Tube rings use the authored particle spacing in place of arc-length
   * spacing.
   */
  public override getPointAt(u: number, target?: THREE.Vector3): THREE.Vector3 {
    return this.getPoint(u, target);
  }

  /**
   * Use the outgoing segment at each SDK ring, with an incoming one at the end.
   */
  public override getTangentAt(
    u: number,
    target: THREE.Vector3 = new THREE.Vector3(),
  ): THREE.Vector3 {
    const offset: number =
      Math.min(this.segments - 1, Math.round(u * this.segments)) * 3;
    return target
      .subVectors(
        this.end.fromArray(this.points, offset + 3),
        this.start.fromArray(this.points, offset),
      )
      .normalize();
  }
}
