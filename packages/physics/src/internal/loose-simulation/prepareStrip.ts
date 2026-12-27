import { AutoMovieGeometryVectorsOperations } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { ILooseStrip } from "./ILooseStrip";

const { dot } = AutoMovieGeometryVectorsOperations;

/** Share of the size of the mesh and of a stretch that is rounding and no distance. */
const NONE: number = 1 / 1_073_741_824;

/**
 * Prepare the surface that a line sweeps along one way.
 *
 * Seen along that way the surface is the line itself, so everything is read in a plane: a point lies on the
 * side of the stretch that is nearest to it, and at a corner on that of both stretches together.
 *
 * @param places Places of the mesh, three numbers each, whose size tells what is rounding.
 * @returns `null` where the line has no length when it is seen along the way, or the way has none.
 * @reference Bærentzen and Aanæs, Signed distance computation using the angle weighted pseudonormal,
 *   IEEE TVCG 11, 2005: the side of a corner by the normals that meet there.
 */
export function prepareStrip(
  { path, seconds, into }: Pick<AutoMoviePhysicsLooseSimulation.ICut, "path" | "seconds"> & { readonly into: IAutoMovieVector3 },
  places: ArrayLike<number>,
): ILooseStrip | null {
  const way: readonly number[] = [into.x, into.y, into.z];
  const deep: number = Math.sqrt(dot(way, way));
  if (deep === 0) return null;
  const { x: right, y: up }: IPlane = squareTo(
    way.map((value) => value / deep),
  );
  const origin: readonly number[] = [path[0], path[1], path[2]];

  /** Read a place from the begin of the line: two numbers across the way, and its share along it. */
  function view(place: readonly number[]): IView {
    const off: readonly number[] = place.map(
      (value, axis) => value - origin[axis],
    );
    return {
      x: dot(off, right),
      y: dot(off, up),
      depth: dot(off, way) / (deep * deep),
    };
  }

  let size: number = 0;
  for (let at: number = 0; at < places.length; at += 3) {
    const { x, y } = view([places[at], places[at + 1], places[at + 2]]);
    size = Math.max(size, Math.abs(x), Math.abs(y));
  }
  const corners: (IView & { readonly second: number })[] = [];
  for (const [at, second] of seconds.entries()) {
    const corner: IView = view([
      path[3 * at],
      path[3 * at + 1],
      path[3 * at + 2],
    ]);
    size = Math.max(size, Math.abs(corner.x), Math.abs(corner.y));
    const last: IView | undefined = corners[corners.length - 1];
    if (!last || lengthOf(corner.x - last.x, corner.y - last.y) > NONE * size)
      corners.push({ ...corner, second });
  }
  const near: number = NONE * size;
  const count: number = corners.length - 1;
  if (count < 1) return null;
  const closed: boolean =
    count > 2 && lengthOf(corners[count].x, corners[count].y) <= near;
  const stretches: readonly IStretch[] = corners.slice(1).map((to, at) => {
    const from = corners[at];
    const [x, y]: [number, number] = [to.x - from.x, to.y - from.y];
    const long: number = lengthOf(x, y);
    return {
      x,
      y,
      square: long * long,
      normal: [-y / long, x / long],
      least: at === 0 && !closed ? -Infinity : 0,
      most: at === count - 1 && !closed ? Infinity : 1,
    };
  });

  function nearest({ x, y }: IView): INearest {
    let best: INearest = { far: Infinity, stretch: 0, share: 0, x: 0, y: 0 };
    for (const [stretch, own] of stretches.entries()) {
      const [u, v]: [number, number] = [
        x - corners[stretch].x,
        y - corners[stretch].y,
      ];
      const share: number = Math.min(
        own.most,
        Math.max(own.least, (u * own.x + v * own.y) / own.square),
      );
      const [across, along]: [number, number] = [
        u - share * own.x,
        v - share * own.y,
      ];
      const far: number = lengthOf(across, along);
      if (far < best.far) best = { far, stretch, share, x: across, y: along };
    }
    return best;
  }
  /** What the line has at a share of a stretch, which may lie before its begin or behind its end. */
  function read(
    stretch: number,
    share: number,
    key: "depth" | "second",
  ): number {
    const [from, to]: [number, number] = [
      corners[stretch][key],
      corners[stretch + 1][key],
    ];
    return from + share * (to - from);
  }
  function reaches(stretch: number, share: number, depth: number): boolean {
    const own: number = depth - read(stretch, share, "depth");
    return share >= -NONE &&
      share <= 1 + NONE &&
      own >= -NONE &&
      own <= 1 + NONE;
  }

  return {
    sideOf: (place) => {
      const { far, stretch, share, x, y } = nearest(view(place));
      if (far <= near) return 0;
      const beside: number = share === 0 ? stretch - 1 : share === 1 ? stretch + 1 : stretch;
      const [one, other]: readonly IStretch[] = [
        stretches[stretch],
        closed
          ? stretches[(beside + count) % count]
          : (stretches[beside] ?? stretches[stretch]),
      ];
      return Math.sign(
        x * (one.normal[0] + other.normal[0]) + y * (one.normal[1] + other.normal[1]),
      );
    },
    cross: (from, to) => {
      const [a, b]: readonly IView[] = [view(from), view(to)];
      const [u, v]: [number, number] = [b.x - a.x, b.y - a.y];
      let found: ILooseStrip.ICrossing | null = null;
      for (const [stretch, own] of stretches.entries()) {
        const turn: number = u * own.y - v * own.x;
        if (turn === 0) continue;
        const [x, y]: [number, number] = [corners[stretch].x - a.x, corners[stretch].y - a.y];
        const share: number = (x * own.y - y * own.x) / turn;
        const along: number = (x * v - y * u) / turn;
        if (
          share <= 0 ||
          share >= 1 ||
          along < own.least - NONE ||
          along > own.most + NONE
        )
          continue;
        const real: boolean = reaches(stretch, along, a.depth + share * (b.depth - a.depth));
        if (!found || (real && !found.real)) found = { share, real };
      }
      return found;
    },
    holds: (place) => {
      const seen: IView = view(place);
      const { stretch, share } = nearest(seen);
      return reaches(stretch, share, seen.depth);
    },
    secondOf: (place) => {
      const { stretch, share } = nearest(view(place));
      return read(stretch, Math.min(1, Math.max(0, share)), "second");
    },
  };
}

/** A place as it is seen along the way. */
interface IView {
  readonly x: number;
  readonly y: number;

  /** Its share of the way. */
  readonly depth: number;
}

/** Two unit axes square to a way. */
interface IPlane {
  readonly x: readonly number[];
  readonly y: readonly number[];
}

/** The line between two of its corners. */
interface IStretch {
  readonly x: number;
  readonly y: number;

  /** Square of its length. */
  readonly square: number;

  /** Unit direction across it. */
  readonly normal: readonly [number, number];

  /** Share from which on it counts. The first stretch goes on before its begin. */
  readonly least: number;

  /** Share up to which it counts. The last one goes on behind its end. */
  readonly most: number;
}

/** Where the line comes nearest to a place. */
interface INearest {
  /** The distance. */
  readonly far: number;
  readonly stretch: number;

  /** Share of the stretch. */
  readonly share: number;

  /** The way from there to the place. */
  readonly x: number;
  readonly y: number;
}

function lengthOf(x: number, y: number): number {
  return Math.sqrt(x * x + y * y);
}

/** Find two unit axes square to a unit vector. */
function squareTo([x, y, z]: readonly number[]): IPlane {
  // The axis that lies least along it keeps its digits.
  const [a, b, c]: readonly number[] =
    Math.abs(x) <= Math.abs(y) && Math.abs(x) <= Math.abs(z)
      ? [0, z, -y]
      : Math.abs(y) <= Math.abs(z)
        ? [-z, 0, x]
        : [y, -x, 0];
  const long: number = Math.sqrt(a * a + b * b + c * c);
  const right: readonly number[] = [a / long, b / long, c / long];
  return {
    x: right,
    y: [
      y * right[2] - z * right[1],
      z * right[0] - x * right[2],
      x * right[1] - y * right[0],
    ],
  };
}
