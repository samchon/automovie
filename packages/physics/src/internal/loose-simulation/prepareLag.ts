import { FRAME } from "../influence/FRAME";
import { readPoint } from "../influence/readPoint";
import { turnInto } from "../influence/turnInto";
import type { ILooseCarrier } from "./ILooseCarrier";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseLag } from "./ILooseLag";
import type { ILooseMover } from "./ILooseMover";
import { findCarrier } from "./findCarrier";
import { measureAlong } from "./measureAlong";
import { readFirmness } from "./readFirmness";
import { readLinkFrames } from "./readLinkFrames";
import { readYield } from "./readYield";
import { squared } from "./squared";

/**
 * Prepare how the parts of a request follow the links that hold them.
 *
 * A point swings back as a pendulum does that is as long as its way to the nearest held point, and faster where the matter
 * is stiff. Where the part states its own lag the farthest point has that one, as the mean delay of a spring that does not
 * swing over, and the nearer ones less, as pendulums of different lengths do. Of several links each carries it by the inverse square of its way there. A piece that hangs together with no
 * held point goes with the nearest one. A part of which nothing is held stands on the root of its body.
 *
 * @reference Shepard, A two-dimensional interpolation function for irregularly-spaced data, ACM 1968: shares by the inverse
 *   square of the distance
 */
export function prepareLag(one: ILooseCase): ILooseLag {
  const { props, matters, laws } = one;
  const movers: ILooseMover[] = [...one.movers];
  const links: ILooseLag.ILink[] = [];
  const points: ILooseLag.IPoint[] = [];
  const restFrames: Map<number, readonly Float64Array[]> = new Map();
  const beginFrames: Map<number, readonly Float64Array[]> = new Map();
  for (const [number, matter] of matters.entries()) {
    const yields = laws.some(
      ({ law, matters: reached }) => law.type === "fluid" && reached.includes(number),
    )
      ? readYield(one, number)
      : null;
    const { index, part: { body }, declared, first, count, mesh, rest } = matter;
    const { rig } = props.bodies[index];
    let stands: readonly Float64Array[] | undefined = restFrames.get(index);
    if (!stands) {
      stands = readLinkFrames(
        rig,
        rig.coordinates.map((coordinate) => coordinate.rest),
      );
      restFrames.set(index, stands);
    }
    const held: Set<number> = new Set();
    const ways: IWay[] = [];
    for (const { link, points: named } of declared.fixed) {
      const seats: readonly number[] = [...new Set(named)].filter(
        (point) => point < count && !held.has(point),
      );
      if (seats.length === 0) continue;
      for (const seat of seats) held.add(seat);
      const place: number = Math.max(
        0,
        rig.links.findIndex(({ id }) => id === link),
      );
      const carrier: ILooseCarrier = findCarrier(
        props,
        movers,
        () => null,
        body,
        place,
        beginFrames,
      );
      ways.push({
        link: links.push({ mover: carrier.mover, root: leadRoot(stands[place], carrier.frame) }) - 1,
        ...measureAlong(mesh, rest, seats),
      });
    }
    if (ways.length === 0) {
      const carrier: ILooseCarrier = findCarrier(
        props,
        movers,
        () => null,
        body,
        0,
        beginFrames,
      );
      const link: number = links.push({ mover: carrier.mover, root: leadRoot(stands[0], carrier.frame) }) -
        1;
      for (let point: number = first; point < first + count; ++point)
        points.push({ point, parent: point, carriers: [{ link, seat: point, share: 1 }], way: 0, firm: 0, rate: null, takes: 0, faces: 0 });
      continue;
    }

    /** Give a piece that nothing holds to the held point that lies nearest. */
    function reach(point: number): void {
      let [near, way, seat]: [number, IWay, number] = [Infinity, ways[0], -1];
      for (const own of ways)
        for (const other of held) {
          if (own.distances[other] !== 0) continue;
          const distance: number = Math.sqrt(
            squared(rest[3 * other] - rest[3 * point]) + squared(rest[3 * other + 1] - rest[3 * point + 1]) + squared(rest[3 * other + 2] - rest[3 * point + 2]),
          );
          if (distance < near) [near, way, seat] = [distance, own, other];
        }
      way.distances[point] = near;
      way.nexts[point] = seat;
      way.ends[point] = seat;
    }
    const nearest: Float64Array = new Float64Array(count);
    for (let point: number = 0; point < count; ++point) {
      if (ways.every(({ distances }) => distances[point] === Infinity))
        reach(point);
      nearest[point] =
        Math.min(...ways.map(({ distances }) => distances[point]));
    }
    const firmness: Float64Array = readFirmness(matter, nearest);
    const free: readonly number[] = [...nearest.keys()].filter((point) => !held.has(point)).sort(
      (a, b) => nearest[a] - nearest[b],
    );
    const longest: number = free.length > 0
      ? nearest[free[free.length - 1]]
      : 0;
    for (const point of free) {
      const own: readonly IWay[] = ways.filter(
        ({ distances }) => distances[point] < Infinity,
      );
      const way: number = nearest[point];
      // Of points that lie in one place the held ones alone count.
      const shares: readonly number[] = own.map(({ distances }) => (way > 0
        ? squared(way / distances[point])
        : Number(distances[point] === 0)));
      const sum: number = shares.reduce((all, share) => all + share, 0);
      points.push({
        point: first + point,
        parent: first + own.find(({ distances }) => distances[point] === way)!.nexts[point],
        carriers: own.map(({ link, ends }, k) => ({
          link,
          seat: first + ends[point],
          share: shares[k] / sum,
        })),
        way,
        firm: firmness[point],
        rate: declared.lag !== undefined && declared.lag > 0 && way > 0
          ? (2 / declared.lag) * Math.sqrt(longest / way)
          : null,
        takes: yields?.takes[point] ?? 0,
        faces: yields?.faces[point] ?? 0,
      });
    }
  }
  return { links, points, movers };
}

/** The ways of the points of a part to what one link holds. */
interface IWay extends ReturnType<typeof measureAlong> {
  /** Number of the link in the list. */
  readonly link: number;
}

/**
 * Write the root at rest in the axes of what carries a link.
 *
 * @param stand The link at rest in the root.
 * @param frame The link in the axes of its carrier.
 */
function leadRoot(stand: Float64Array, frame: Float64Array): Float64Array {
  function lead(x: number, y: number, z: number): readonly number[] {
    const [a, b, c] = turnInto(
      stand,
      0,
      x - stand[0],
      y - stand[1],
      z - stand[2],
    );
    return readPoint(frame, 0, { x: a, y: b, z: c });
  }
  const out: Float64Array = new Float64Array(FRAME);
  const origin: readonly number[] = lead(0, 0, 0);
  const axes: readonly (readonly number[])[] = [
    lead(1, 0, 0),
    lead(0, 1, 0),
    lead(0, 0, 1),
  ];
  for (let row: number = 0; row < 3; ++row) {
    out[row] = origin[row];
    for (let column: number = 0; column < 3; ++column)
      out[3 + 3 * row + column] = axes[column][row] - origin[row];
  }
  return out;
}
