import type { IRoomCell } from "./IRoomCell";

type Triple = readonly [number, number, number];

/**
 * List cells that cover all places to which an edge is nearer than the rest of the triangles at it.
 *
 * The directions of these places are a wedge across the edge, which turns away from each triangle.
 * It is divided until no direction in a cell leaves its axis by more than the angle. An edge between
 * two triangles in one plane has none.
 *
 * @param tips The third corner of each triangle at the edge. With one left out the cells cover more
 *   than they have to.
 * @param cosine The cosine of the greatest angle between the axis of a cell and a direction in it.
 */
export function listEdgeCells(
  from: Triple,
  to: Triple,
  tips: readonly Triple[],
  cosine: number,
): readonly IRoomCell[] {
  const way: Triple = subtract(to, from);
  if (dot(way, way) === 0) return [];
  const along: Triple = unite(way);
  // Any direction that is not along the edge gives one across it.
  const least: number = [0, 1, 2].reduce((best: number, axis: number): number =>
    Math.abs(along[axis]!) < Math.abs(along[best]!) ? axis : best,
  );
  const across: Triple = unite(
    cross(along, [least === 0 ? 1 : 0, least === 1 ? 1 : 0, least === 2 ? 1 : 0]),
  );
  const up: Triple = cross(along, across);
  const back: Triple = [-across[0], -across[1], -across[2]];
  const down: Triple = [-up[0], -up[1], -up[2]];

  let wedges: readonly (readonly [Triple, Triple])[] = [
    [across, up], [up, back], [back, down], [down, across],
  ];
  for (const tip of tips) {
    const reach: Triple = subtract(tip, from);
    const share: number = dot(reach, along);
    const plain: Triple = subtract(reach, [along[0] * share, along[1] * share, along[2] * share]);
    if (dot(plain, plain) === 0) continue;
    const inward: Triple = unite(plain);
    wedges = wedges.flatMap((wedge) => {
      const kept: readonly [Triple, Triple] | null = turnAway(wedge, inward);
      return kept === null ? [] : [kept];
    });
  }

  const cells: IRoomCell[] = [];
  for (const [one, other] of wedges) divide(one, other);
  return cells;

  function divide(one: Triple, other: Triple): void {
    const axis: Triple = unite([one[0] + other[0], one[1] + other[1], one[2] + other[2]]);
    const height: number = Math.min(dot(axis, one), dot(axis, other));
    if (height < cosine) {
      divide(one, axis);
      divide(axis, other);
      return;
    }
    const [low, high]: readonly Triple[] = [one, other].map((side: Triple): Triple => {
      const rise: number = dot(axis, side);
      return [side[0] / rise, side[1] / rise, side[2] / rise];
    });
    // The wedges turn from `across` to `up`, so this order is anticlockwise against the axis.
    cells.push({
      axis,
      feet: [...from, ...from, ...to, ...to],
      ways: [...low!, ...high!, ...high!, ...low!],
      both: false,
    });
  }
}

/** The part of a wedge below a right angle that turns away from a direction. */
function turnAway(
  [one, other]: readonly [Triple, Triple],
  inward: Triple,
): readonly [Triple, Triple] | null {
  const from: number = dot(one, inward);
  const to: number = dot(other, inward);
  let kept: readonly [Triple, Triple] = [one, other];
  if (from > 0 || to > 0) {
    if (from >= 0 && to >= 0) return null;
    const share: number = from / (from - to);
    const middle: Triple = unite([
      one[0] + (other[0] - one[0]) * share,
      one[1] + (other[1] - one[1]) * share,
      one[2] + (other[2] - one[2]) * share,
    ]);
    kept = from > 0 ? [middle, other] : [one, middle];
  }
  const width: Triple = subtract(kept[1], kept[0]);
  // Beside a wedge this narrow the cell of a face stands as good as in the same place.
  return dot(width, width) > NARROWEST * NARROWEST ? kept : null;
}

function subtract(a: Triple, b: Triple): Triple {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function cross(a: Triple, b: Triple): Triple {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function dot(a: Triple, b: Triple): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

/** The same direction with the length one. The greatest part is taken out first against overflow. */
function unite([x, y, z]: Triple): Triple {
  const most: number = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
  const [u, v, w]: Triple = [x / most, y / most, z / most];
  const length: number = Math.sqrt(u * u + v * v + w * w);
  return [u / length, v / length, w / length];
}

/** The width of a wedge beside which the direction of a face is as good. */
const NARROWEST: number = 1 / 1_073_741_824;
