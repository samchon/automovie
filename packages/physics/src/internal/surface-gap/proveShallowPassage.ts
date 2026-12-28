import type { AutoMoviePhysicsSurfaceGap } from "../../services/AutoMoviePhysicsSurfaceGap";
import type { ICrossingSlot } from "../surface-crossing/ICrossingSlot";
import type { IGapWay } from "./IGapWay";

/**
 * Prove by one plane that two surfaces sink no deeper into each other than they may.
 *
 * The box of each surface in its own frame bounds its reach along a direction from both sides, so
 * most directions are proven or refused by the boxes. The vertices are read for the others alone.
 */
export function proveShallowPassage({
  a,
  b,
  depth,
  tolerance,
}: AutoMoviePhysicsSurfaceGap.ISinking): boolean {
  const one: IGapWay = a as IGapWay;
  const other: IGapWay = b as IGapWay;
  const ways: readonly IGapWay[] = [one, other];
  if (ways.some(({ slots }): boolean => slots[0].shape.stated.indices.length === 0)) return true;
  if (ways.some(({ slots }): boolean => slots[0].shape !== slots[1].shape)) return false;
  let least: number = -depth - tolerance;
  const directions: Direction[] = [];
  for (const { slots, unsure, unbent, arc } of ways) {
    const height: number | null = arc();
    if (height === null) return false;
    least += height + unsure;
    if (!unbent) continue;
    const { place }: ICrossingSlot = slots[0];
    for (let at: number = 0; at < 9; at += 3) {
      const [x, y, z]: Direction = [place[at]!, place[at + 1]!, place[at + 2]!];
      const length: number = Math.sqrt(x * x + y * y + z * z);
      directions.push([x / length, y / length, z / length]);
    }
  }
  directions.push([1, 0, 0], [0, 1, 0], [0, 0, 1]);

  /** The directions, from the lower surface to the upper one, that the boxes do not refuse. */
  const open: { readonly direction: Direction; readonly upper: IGapWay; readonly lower: IGapWay }[] =
    [];
  for (const direction of directions)
    for (const [upper, lower] of [[one, other], [other, one]] as const) {
      const rooms: readonly IRange[] = [0, 1].map((end: number): IRange => {
        const above: IRange = boundLow(upper.slots[end]!, direction, 1);
        const below: IRange = boundLow(lower.slots[end]!, direction, -1);
        return { from: above.from + below.from, to: above.to + below.to };
      });
      if (rooms.every(({ from }): boolean => from >= least)) return true;
      if (rooms.every(({ to }): boolean => to >= least)) open.push({ direction, upper, lower });
    }
  return open.some(({ direction, upper, lower }): boolean =>
    [0, 1].every(
      (end: number): boolean =>
        measureLow(upper.slots[end]!, direction, 1) + measureLow(lower.slots[end]!, direction, -1) >=
          least,
    ),
  );
}

type Direction = readonly [number, number, number];

/** A number between two others. */
interface IRange {
  readonly from: number;
  readonly to: number;
}

/** A direction, or its opposite, in the frame of a surface, and the origin along it. */
function turnInto(
  { place }: ICrossingSlot,
  [x, y, z]: Direction,
  sign: 1 | -1,
): readonly [number, number, number, number] {
  const along = (at: number): number =>
    sign * (x * place[at]! + y * place[at + 1]! + z * place[at + 2]!);
  return [along(0), along(3), along(6), along(9)];
}

/**
 * Bound the least coordinate of a surface along a direction by its box. The surface touches each
 * side of the box, and the place where it does lies no farther than the side reaches.
 */
function boundLow(slot: ICrossingSlot, direction: Direction, sign: 1 | -1): IRange {
  const turned: readonly number[] = turnInto(slot, direction, sign);
  let from: number = turned[3]!;
  let high: number = turned[3]!;
  let widest: number = 0;
  for (let axis: number = 0; axis < 3; ++axis) {
    const one: number = turned[axis]! * slot.extent[axis]!;
    const other: number = turned[axis]! * slot.extent[axis + 3]!;
    from += Math.min(one, other);
    high += Math.max(one, other);
    widest = Math.max(widest, Math.abs(other - one));
  }
  return { from, to: high - widest };
}

/** The least coordinate of a surface along a direction in the world. */
function measureLow(slot: ICrossingSlot, direction: Direction, sign: 1 | -1): number {
  const { local, shape }: ICrossingSlot = slot;
  const [u, v, w, origin] = turnInto(slot, direction, sign);
  let low: number = Infinity;
  for (const piece of shape.form().pieces)
    for (const vertex of piece)
      low = Math.min(low, u * local[3 * vertex]! + v * local[3 * vertex + 1]! + w * local[3 * vertex + 2]!);
  return low + origin;
}
