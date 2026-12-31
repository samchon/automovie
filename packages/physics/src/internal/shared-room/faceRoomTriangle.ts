/**
 * The normal of a triangle, of length one, on the side from which its corners run anticlockwise.
 *
 * The sides are measured by the longest one first, so neither a great nor a small triangle leaves
 * the range of the numbers.
 *
 * The product of two long sides of a narrow triangle rounds by more than its own size bears. What of
 * that leans along the triangle would lift a plane over its far end by a share of the whole length,
 * so it is taken out. What is left leans across the triangle, over which it lifts next to nothing.
 *
 * @param corner Three corners in a row from `at`.
 * @returns `null` for a triangle so narrow that rounding decides where it faces. It is thinner than
 *   a part in 2^40 of its length. The search cannot exclude a room from its neighbours alone.
 */
export function faceRoomTriangle(
  corner: ArrayLike<number>,
  at: number,
): [number, number, number] | null {
  const [u, v, w]: readonly (readonly number[])[] = [[0, 3], [0, 6], [3, 6]].map(
    ([from, to]: readonly number[]): readonly number[] =>
      [0, 1, 2].map((axis: number): number => corner[at + to! + axis]! - corner[at + from! + axis]!),
  );
  const longest: number = Math.max(...u!.map(Math.abs), ...v!.map(Math.abs));
  if (longest === 0) return null;
  const sides: readonly (readonly number[])[] = [u!, v!, w!].map(
    (side: readonly number[]): readonly number[] => side.map((one: number): number => one / longest),
  );
  const [ux, uy, uz]: readonly number[] = sides[0]!;
  const [vx, vy, vz]: readonly number[] = sides[1]!;
  const x: number = uy! * vz! - uz! * vy!;
  const y: number = uz! * vx! - ux! * vz!;
  const z: number = ux! * vy! - uy! * vx!;
  if (Math.sqrt(x * x + y * y + z * z) <= NARROWEST) return null;
  const [a, b, c]: readonly number[] = sides.reduce((most, side) =>
    square(side) > square(most) ? side : most,
  );
  const lean: number = (x * a! + y * b! + z * c!) / square([a!, b!, c!]);
  const [p, q, r]: readonly number[] = [x - lean * a!, y - lean * b!, z - lean * c!];
  const length: number = Math.sqrt(square([p!, q!, r!]));
  return [p! / length, q! / length, r! / length];
}

function square([x, y, z]: readonly number[]): number {
  return x! * x! + y! * y! + z! * z!;
}

/** Twice the area of a triangle beside the square of its longest side, 1. */
const NARROWEST: number = 1 / 1_099_511_627_776;
