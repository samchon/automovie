/**
 * The most bytes one particle adds to a kept integration state: its position,
 * velocity and carried target velocity, its inverse mass, its place among the
 * externally held particles and its release flag. Kept states share the tether
 * tables their boundary built.
 */
export const SOFT_BODY_PARTICLE_BYTES: number = (3 * 3 + 1 + 1) * 8 + 1;
