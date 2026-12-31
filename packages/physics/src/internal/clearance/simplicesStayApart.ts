/**
 * Tell whether two simplices whose corners move straight stay farther apart than a distance over a
 * whole span.
 *
 * The difference of a place of one and a place of the other is affine in the time and in each
 * barycentric coordinate when the others are fixed, so over a box of these parameters every
 * component of it lies within its values at the corners of the box. A box whose corners bound the
 * difference away from zero needs no more search. Any other is halved along the parameter that
 * moves the difference most, the earlier half first. A corner inside the domain that comes within
 * the distance, a spent budget and a parameter with no number between its ends prove nothing.
 *
 * Two parameters are used by the pair: two coordinates of a triangle against a point, or one of each
 * of two edges. With the time they make three.
 *
 * @param first Corners of one simplex, three numbers each: all at the start of the span and then
 *   all at its end.
 * @param second Those of the other, in the same way.
 * @param need Metres that must stay between them, with every allowance for rounding and bending.
 * @param budget Boxes that may still be read. It is written.
 * @returns `true` only when every pair of places of every moment lies farther than `need`.
 * @reference X. Provot, Collision and self-collision handling in cloth model dedicated to design
 *   garments, 1997: the vertex-face and edge-edge events of moving triangles.
 * @reference P. Herholz and A. Jacobson, interval root finding over the parameters of a primitive
 *   pair (tight inclusion continuous collision detection), 2020.
 */
export function simplicesStayApart(
  first: Float64Array,
  second: Float64Array,
  need: number,
  budget: { boxes: number },
): boolean {
  const firstCount: number = first.length / 6;
  const secondCount: number = second.length / 6;
  // Time, then the coordinates of the first simplex, then those of the second.
  const parameters: number = firstCount + secondCount - 1;
  const triangle: number = firstCount === 3 ? 1 : secondCount === 3 ? firstCount : -1;
  const corner: Float64Array = new Float64Array(parameters);
  const differences: Float64Array = new Float64Array(3 << parameters);
  const one: Float64Array = new Float64Array(3);
  const other: Float64Array = new Float64Array(3);

  function place(out: Float64Array, points: Float64Array, count: number, from: number): void {
    const time: number = corner[0]!;
    for (let axis: number = 0; axis < 3; ++axis) {
      const at = (vertex: number): number =>
        (1 - time) * points[3 * vertex + axis]! + time * points[3 * (count + vertex) + axis]!;
      const origin: number = at(0);
      let value: number = origin;
      for (let vertex: number = 1; vertex < count; ++vertex)
        value += corner[from + vertex - 1]! * (at(vertex) - origin);
      out[axis] = value;
    }
  }

  const open: Float64Array[] = [Float64Array.from({ length: 2 * parameters }, (_, i) => (i < parameters ? 0 : 1))];
  while (open.length > 0) {
    if (--budget.boxes < 0) return false;
    const box: Float64Array = open.pop()!;
    // Nothing of a box beyond the diagonal of the triangle belongs to it.
    if (triangle > 0 && box[triangle]! + box[triangle + 1]! > 1) continue;
    let lowX: number = Infinity;
    let lowY: number = Infinity;
    let lowZ: number = Infinity;
    let highX: number = -Infinity;
    let highY: number = -Infinity;
    let highZ: number = -Infinity;
    let scale: number = 0;
    let near: boolean = false;
    for (let mask: number = 0; mask < 1 << parameters; ++mask) {
      for (let p: number = 0; p < parameters; ++p)
        corner[p] = box[mask & (1 << p) ? parameters + p : p]!;
      place(one, first, firstCount, 1);
      place(other, second, secondCount, firstCount);
      const x: number = one[0]! - other[0]!;
      const y: number = one[1]! - other[1]!;
      const z: number = one[2]! - other[2]!;
      differences[3 * mask] = x;
      differences[3 * mask + 1] = y;
      differences[3 * mask + 2] = z;
      lowX = Math.min(lowX, x);
      lowY = Math.min(lowY, y);
      lowZ = Math.min(lowZ, z);
      highX = Math.max(highX, x);
      highY = Math.max(highY, y);
      highZ = Math.max(highZ, z);
      scale = Math.max(
        scale,
        Math.abs(one[0]!), Math.abs(one[1]!), Math.abs(one[2]!),
        Math.abs(other[0]!), Math.abs(other[1]!), Math.abs(other[2]!),
      );
      if (
        (triangle < 0 || corner[triangle]! + corner[triangle + 1]! <= 1) &&
        Math.sqrt(x * x + y * y + z * z) <= need
      )
        near = true;
    }
    if (!(scale < Infinity)) return false;
    // Interpolation, barycentric sums and the difference are each rounded.
    const pad: number = 64 * (Number.EPSILON * scale + Number.MIN_VALUE);
    const gapX: number = Math.max(0, lowX - pad, -highX - pad);
    const gapY: number = Math.max(0, lowY - pad, -highY - pad);
    const gapZ: number = Math.max(0, lowZ - pad, -highZ - pad);
    if (Math.sqrt(gapX * gapX + gapY * gapY + gapZ * gapZ) * (1 - 8 * Number.EPSILON) > need)
      continue;
    if (near) return false;
    let widest: number = -1;
    let along: number = 0;
    for (let p: number = 0; p < parameters; ++p) {
      let spread: number = 0;
      for (let mask: number = 0; mask < 1 << parameters; ++mask) {
        if (mask & (1 << p)) continue;
        const high: number = mask | (1 << p);
        spread = Math.max(
          spread,
          Math.abs(differences[3 * high]! - differences[3 * mask]!) +
            Math.abs(differences[3 * high + 1]! - differences[3 * mask + 1]!) +
            Math.abs(differences[3 * high + 2]! - differences[3 * mask + 2]!),
        );
      }
      if (spread > widest) [widest, along] = [spread, p];
    }
    const low: number = box[along]!;
    const high: number = box[parameters + along]!;
    const middle: number = low + (high - low) / 2;
    if (!(middle > low && middle < high)) return false;
    const later: Float64Array = box.slice();
    later[along] = middle;
    box[parameters + along] = middle;
    // The earlier half is read first.
    open.push(later, box);
  }
  return true;
}
