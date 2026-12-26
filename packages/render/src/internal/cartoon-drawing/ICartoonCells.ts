import type * as THREE from "three";

/** Uniform values of one material drawn as a cartoon. */
export interface ICartoonCells {
  /** Diffuse RGB multipliers and their threshold cosines, in ascending order. */
  readonly automovieCartoonStops?: THREE.IUniform<THREE.Vector4[]>;

  /** Diffuse and highlight half-widths in cosine units. */
  readonly automovieCartoonSoftness?: THREE.IUniform<THREE.Vector2>;

  /** Minimum half-vector cosine for an authored highlight. */
  readonly automovieCartoonSpecular?: THREE.IUniform<number>;

  /** Rim radiance times strength in linear RGB, and the view exponent. */
  readonly automovieCartoonRim?: THREE.IUniform<THREE.Vector4>;

  /** What a shadow multiplies the lit colour by. */
  readonly automovieCartoonShadow: THREE.IUniform<THREE.Color>;

  /** Cosine to the key at which light turns into shade. */
  readonly automovieCartoonEdge: THREE.IUniform<number>;

  /** Cosine to the key from which the third step begins. */
  readonly automovieCartoonBright: THREE.IUniform<number>;

  /** Radius under which paint and shadows lose their shape, widths of the line. */
  readonly automovieCartoonDetail: THREE.IUniform<number>;

  /**
   * The line: its width in pixels, its stroke in metres, and the metres that a
   * pixel spans as `z + w × depth`.
   */
  readonly automovieCartoonLine: THREE.IUniform<THREE.Vector4>;

  /** Coverage under which the source cuts its picture away; zero cuts nothing. */
  readonly automovieCartoonCut: THREE.IUniform<number>;

  /** Centre of a mass in its mesh's frame, metres. */
  readonly automovieCartoonCentre: THREE.IUniform<THREE.Vector3>;

  /** Half of a mass's size along each axis of its mesh, metres. */
  readonly automovieCartoonHalf: THREE.IUniform<THREE.Vector3>;
}
