/**
 * Find the push of a stream on one face, along the normal of the face.
 *
 * One law holds for every angle: `(4 + π) sin α / (4 + π sin α)` times the push at a right
 * angle. Its part across the stream is the lift and the part along it the resistance.
 *
 * @param across Speed of the face against the stream along its normal, metres per second.
 * @param speed The whole speed.
 * @param weight Half the density times the coefficient times the area, kg / m.
 * @returns Newtons along the normal, against the way in which the face moves.
 * @reference Rayleigh, On the Resistance of Fluids, Philosophical Magazine 2, 1876, after
 *   Kirchhoff, as quoted by Fage and Johansen, Proceedings of the Royal Society A 116,
 *   1927.
 */
export function pushFace(across: number, speed: number, weight: number): number {
  if (speed === 0) return 0;
  return (-weight * (4 + Math.PI) * speed * speed * across) / (4 * speed + Math.PI * Math.abs(across));
}
