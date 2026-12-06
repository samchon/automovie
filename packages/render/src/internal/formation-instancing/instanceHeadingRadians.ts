/**
 * One instance set's base heading in radians, to the last bit.
 *
 * Not `THREE.MathUtils.degToRad`. That multiplies by a rounded `PI / 180`,
 * while the engine divides by 180 after multiplying by `Math.PI`, and the two
 * disagree in the final ulp for a great many headings. A member of a set that
 * declares no rotation carries no quaternion, so its batch matrix is turned by
 * this heading, which has to be the one the engine placed the member with
 * rather than a neighbouring double.
 */
export function instanceHeadingRadians(facingDeg: number): number {
  return (facingDeg * Math.PI) / 180;
}
