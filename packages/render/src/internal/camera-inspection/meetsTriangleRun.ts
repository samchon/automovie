/**
 * Whether a ray can meet the box of a triangle run, by its three slabs.
 *
 * The box is widened by more than the rounding of the triangle test, which
 * counts a ray through an edge as a hit, so no such triangle is left out.
 */
export function meetsTriangleRun(
  boxes: ArrayLike<number>,
  at: number,
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
): boolean {
  let enter: number = 0;
  let leave: number = Infinity;
  for (let axis: number = 0; axis < 3; ++axis) {
    const low: number = boxes[at + axis]!;
    const high: number = boxes[at + axis + 3]!;
    const from: number = axis === 0 ? ox : axis === 1 ? oy : oz;
    const along: number = axis === 0 ? dx : axis === 1 ? dy : dz;
    const slack: number =
      1e-12 * (Math.abs(low) + Math.abs(high) + Math.abs(from));
    if (along === 0) {
      if (from < low - slack || from > high + slack) return false;
      continue;
    }
    const near: number = ((along > 0 ? low - slack : high + slack) -
      from) /
      along;
    const far: number = ((along > 0 ? high + slack : low - slack) -
      from) /
      along;
    if (near > enter) enter = near;
    if (far < leave) leave = far;
  }
  return leave >= enter - 1e-12 * Math.abs(enter);
}
