/**
 * Cut one cube of a grid between its inner and its outer corners.
 *
 * The cube is six tetrahedra that share its diagonal, one for each order of the
 * three axes. A corner is named by three bits, one for each axis, and every edge
 * leads from a corner to one that holds its bits too. Neighbouring cubes divide
 * their common square alike, so the faces of all cubes close.
 *
 * The cuts by the signs of the corners are those of Doi and Koide (1991).
 *
 * @param inside Whether each of the eight corners lies in the body.
 * @param face Receives each triangle as three edges, given by their two
 *   corners, the inner one first. It turns counterclockwise seen from outside.
 */
export function cutRecoveryCell(
  inside: readonly boolean[],
  face: (
    a: readonly [number, number],
    b: readonly [number, number],
    c: readonly [number, number],
  ) => void,
): void {
  type Edge = readonly [number, number];
  /** The middle of an edge, doubled to stay whole. */
  function middle(edge: Edge): number[] {
    return [0, 1, 2].map(
      (axis: number): number =>
        ((edge[0] >> axis) & 1) + ((edge[1] >> axis) & 1),
    );
  }
  /** A cut separates its corners wherever it meets the edges, so the middles tell its side. */
  function emit(a: Edge, b: Edge, c: Edge): void {
    const [p, q, r]: number[][] = [middle(a), middle(b), middle(c)];
    const e: number[] = q!.map((x: number, i: number): number => x - p![i]!);
    const f: number[] = r!.map((x: number, i: number): number => x - p![i]!);
    const out: number[] = [0, 1, 2].map(
      (axis: number): number => ((a[1] >> axis) & 1) - ((a[0] >> axis) & 1),
    );
    const side: number =
      (e[1]! * f[2]! - e[2]! * f[1]!) * out[0]! +
      (e[2]! * f[0]! - e[0]! * f[2]!) * out[1]! +
      (e[0]! * f[1]! - e[1]! * f[0]!) * out[2]!;
    if (side > 0) face(a, b, c);
    else face(a, c, b);
  }
  for (const first of [1, 2, 4])
    for (const second of [1, 2, 4]) {
      if (first === second) continue;
      const corners: number[] = [0, first, first | second, 7];
      const inner: number[] = corners.filter(
        (corner: number): boolean => inside[corner]!,
      );
      const outer: number[] = corners.filter(
        (corner: number): boolean => !inside[corner]!,
      );
      if (inner.length === 2) {
        const [a, b]: number[] = inner;
        const [c, d]: number[] = outer;
        emit([a!, c!], [a!, d!], [b!, d!]);
        emit([a!, c!], [b!, d!], [b!, c!]);
      } else if (inner.length === 1 || outer.length === 1) {
        const [x, y, z]: Edge[] = inner.flatMap((i: number): Edge[] =>
          outer.map((o: number): Edge => [i, o]),
        );
        emit(x!, y!, z!);
      }
    }
}
