/** Write the 3 by 3 matrix that leaves of a vector only its part across a unit direction. */
export function crossPart(x: number, y: number, z: number): readonly number[] {
  return [
    1 - x * x,
    -x * y,
    -x * z,
    -y * x,
    1 - y * y,
    -y * z,
    -z * x,
    -z * y,
    1 - z * z,
  ];
}
