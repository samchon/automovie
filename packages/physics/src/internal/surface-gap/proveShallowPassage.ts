import type { AutoMoviePhysicsSurfaceGap } from "../../services/AutoMoviePhysicsSurfaceGap";
import type { ICrossingSlot } from "../surface-crossing/ICrossingSlot";
import { boundGapRounding } from "./boundGapRounding";
import { isUnbent } from "./isUnbent";
import { measureTurnArc } from "./measureTurnArc";
import { readGapWay } from "./readGapWay";

/** Prove by one plane that two surfaces sink no deeper into each other than they may. */
export function proveShallowPassage({
  a,
  b,
  depth,
  tolerance,
}: AutoMoviePhysicsSurfaceGap.ISinking): boolean {
  const ways: readonly (readonly [ICrossingSlot, ICrossingSlot])[] = [readGapWay(a), readGapWay(b)];
  if (ways.some(([from]): boolean => from.shape.stated.indices.length === 0)) return true;
  if (ways.some(([from, to]): boolean => from.shape !== to.shape)) return false;
  let least: number = -depth - tolerance;
  const directions: Direction[] = [];
  for (const way of ways) {
    const arc: number | null = measureTurnArc(way);
    if (arc === null) return false;
    least +=
      arc +
      Math.max(
        ...way.map(({ error, extent, place }): number => error + boundGapRounding(extent, place)),
      );
    if (!way.every(isUnbent)) continue;
    const { place }: ICrossingSlot = way[0];
    for (let at: number = 0; at < 9; at += 3) {
      const [x, y, z]: Direction = [place[at]!, place[at + 1]!, place[at + 2]!];
      const length: number = Math.sqrt(x * x + y * y + z * z);
      directions.push([x / length, y / length, z / length]);
    }
  }
  directions.push([1, 0, 0], [0, 1, 0], [0, 0, 1]);
  const [one, other] = ways;
  return directions.some((direction: Direction): boolean => {
    const [low, high] = measureAlong(one![0], direction);
    const [from, to] = measureAlong(other![0], direction);
    const above: boolean = low - to >= least;
    if (!above && from - high < least) return false;
    const [endLow, endHigh] = measureAlong(one![1], direction);
    const [endFrom, endTo] = measureAlong(other![1], direction);
    return (above ? endLow - endTo : endFrom - endHigh) >= least;
  });
}

type Direction = readonly [number, number, number];

/** The least and the greatest coordinate of a surface along a direction in the world. */
function measureAlong(
  { local, place, shape }: ICrossingSlot,
  [x, y, z]: Direction,
): readonly [number, number] {
  const [u, v, w, origin] = [0, 3, 6, 9].map(
    (at: number): number => x * place[at]! + y * place[at + 1]! + z * place[at + 2]!,
  );
  let low: number = Infinity;
  let high: number = -Infinity;
  for (const piece of shape.form().pieces)
    for (const vertex of piece) {
      const along: number =
        u! * local[3 * vertex]! + v! * local[3 * vertex + 1]! + w! * local[3 * vertex + 2]!;
      if (along < low) low = along;
      if (along > high) high = along;
    }
  return [low + origin!, high + origin!];
}
