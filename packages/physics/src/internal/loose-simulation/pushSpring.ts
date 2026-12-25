/**
 * Find the force of a spring that holds a place and slips when it pulls too much.
 *
 * It is dry friction: at rest it stands still, and beyond its limit the place that it holds
 * moves along behind.
 *
 * @param way From the held place to the present one, metres.
 * @param give Metres for each newton.
 * @param most Greatest force, newtons, infinity for a spring that never slips.
 * @returns The force, how much of the way is still held, and the rise of the force against
 *   the way, row by row.
 * @reference Cundall and Strack, A discrete numerical model for granular assemblies,
 *   Géotechnique 29, 1979: the shear force and its limit.
 */
export function pushSpring(
  way: readonly [number, number, number],
  give: number,
  most: number,
): { readonly force: [number, number, number]; readonly slips: boolean; readonly stiffness: readonly number[]; readonly along: readonly [number, number, number] } {
  const [x, y, z] = way;
  const length: number = Math.sqrt(x * x + y * y + z * z);
  if (length <= most * give)
    return { force: [-x / give, -y / give, -z / give], slips: false, stiffness: [1 / give, 0, 0, 0, 1 / give, 0, 0, 0, 1 / give], along: [0, 0, 0] };
  const [a, b, c]: [number, number, number] = [
    x / length,
    y / length,
    z / length,
  ];
  const side: number = most / length;
  return {
    force: [-most * a, -most * b, -most * c],
    slips: true,
    along: [a, b, c],
    stiffness: [
      side * (1 - a * a),
      -side * a * b,
      -side * a * c,
      -side * b * a,
      side * (1 - b * b),
      -side * b * c,
      -side * c * a,
      -side * c * b,
      side * (1 - c * c),
    ],
  };
}
