/** A height at which something keeps a particle of a cloth, while it is free to slide along that level. */
export interface IGarmentLevel {
  /** Particle of the cloth. */
  readonly particle: number;

  /** World height in metres. */
  readonly height: number;
}
