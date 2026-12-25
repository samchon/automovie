/**
 * Turn a direction by the attitude of a link.
 *
 * @param places Seven numbers for each link: its place, then its unit quaternion.
 * @param at First number of the link.
 * @param way 1 from the link into the world, -1 back.
 */
export function turnDirection(
  places: Float64Array,
  at: number,
  way: 1 | -1,
  x: number,
  y: number,
  z: number,
  out: Float64Array,
): void {
  const qx: number = way *
    places[at +
    3]!, qy: number = way *
    places[at +
    4]!, qz: number = way *
    places[at +
    5]!, qw: number = places[at +
    6]!;
  const tx: number = 2 *
    (qy * z -
    qz * y), ty: number = 2 *
    (qz * x -
    qx * z), tz: number = 2 *
    (qx * y -
    qy * x);
  out[0] = x + qw * tx + qy * tz - qz * ty;
  out[1] = y + qw * ty + qz * tx - qx * tz;
  out[2] = z + qw * tz + qx * ty - qy * tx;
}
