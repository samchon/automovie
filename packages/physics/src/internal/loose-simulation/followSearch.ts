import type { IAutoMovieVector3 } from "@automovie/interface";

import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { FRAME } from "../influence/FRAME";
import { readPoint } from "../influence/readPoint";
import { turnInto } from "../influence/turnInto";
import { turnVector } from "../influence/turnVector";
import { writeAttitude } from "../influence/writeAttitude";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseContact } from "./ILooseContact";
import type { ILooseSearch } from "./ILooseSearch";
import { multiplyTurns } from "./multiplyTurns";

/**
 * Follow what a search found of two solids to where both are now.
 *
 * The nearest point of each solid goes with it, and a point of a list as the middle of two such
 * points. The direction turns with the solid whose face gives it. A point that slid by `m` over a
 * surface of the radius `r` is then wrong by `m^2 / 2r`, so the points count for small ways alone.
 *
 * @returns The distance, the points, and the farthest that a point near both has moved against the other solid.
 * @reference [Box2D](https://github.com/erincatto/box2d), `src/contact_solver.c`: contact points are
 *   found once for a whole step, and its small steps follow them by the movement of both bodies.
 */
export function followSearch(
  { links }: Pick<ILooseCase, "links">,
  { found: { meet: { a, b }, gap, reading }, near, poses: before }: ILooseSearch,
  poses: Float64Array,
): { readonly gap: number; readonly moved: number; readonly contacts: readonly ILooseContact[] } {
  const [first, second]: readonly IMove[] = [a, b].map((link) =>
    readMove(before, poses, link),
  );
  if (first!.isStill && second!.isStill)
    return { gap, moved: 0, contacts: near?.contacts ?? [] };
  const [one, two] = [
    first!.carry(reading.pointA),
    second!.carry(reading.pointB),
  ];
  // How far the second solid goes from the first one at their nearest points.
  const way: readonly number[] = [
    two[0] - one[0] - (reading.pointB.x - reading.pointA.x),
    two[1] - one[1] - (reading.pointB.y - reading.pointA.y),
    two[2] - one[2] - (reading.pointB.z - reading.pointA.z),
  ];
  // Both touch within the smaller one, so no point there is farther from the nearest one than that is wide.
  const wide: number = 2 *
    Math.min(links!.balls[4 * a + 3]!, links!.balls[4 * b + 3]!);
  const turned: number = readTurned(before, poses, a, b);
  return {
    gap: gap + way[0]! * reading.normal.x + way[1]! * reading.normal.y + way[2]! * reading.normal.z,
    moved: upperSum(upperHypot3(way[0]!, way[1]!, way[2]!), upperProduct(wide, turned)),
    contacts: (near?.contacts ?? []).map((contact) => follow(contact)),
  };

  function follow(contact: ILooseContact): ILooseContact {
    const [x, y, z] = contact.place;
    const [nx, ny, nz] = contact.normal;
    const half: number = contact.depth / 2;
    const from = first!.carry({
      x: x + half * nx,
      y: y + half * ny,
      z: z + half * nz,
    });
    const to = second!.carry({
      x: x - half * nx,
      y: y - half * ny,
      z: z - half * nz,
    });
    const normal = (isGivenByFirst(contact) ? first! : second!).turn({
      x: nx,
      y: ny,
      z: nz,
    });
    return {
      ...contact,
      normal,
      depth: normal[0] * (from[0] - to[0]) + normal[1] * (from[1] - to[1]) + normal[2] * (from[2] - to[2]),
      place: [
        (from[0] + to[0]) / 2,
        (from[1] + to[1]) / 2,
        (from[2] + to[2]) / 2,
      ],
    };
  }

  /** Whether a face of the first solid gives the direction. A solid without corners is a surface, and its faces always do. */
  function isGivenByFirst({ id }: ILooseContact): boolean {
    if (!links!.cores[a]![0]) return true;
    return links!.cores[b]![0] !== null && id >= 0 && id % 2 === 1;
  }
}

/** How a link goes from one place and attitude to another. */
interface IMove {
  readonly isStill: boolean;
  readonly carry: (
    point: IAutoMovieVector3,
  ) => readonly [number, number, number];
  readonly turn: (
    vector: IAutoMovieVector3,
  ) => readonly [number, number, number];
}

function readMove(
  before: Float64Array,
  after: Float64Array,
  link: number,
): IMove {
  let isStill: boolean = true;
  for (let at: number = 7 *
    link; isStill && at < 7 * link + 7; ++at)
    isStill = before[at] === after[at];
  if (isStill)
    return { isStill, carry: ({ x, y, z }) => [x, y, z], turn: ({ x, y, z }) => [x, y, z] };
  const [from, to] = [frameOf(before, link), frameOf(after, link)];
  return {
    isStill,
    carry: (point) => {
      const [x, y, z] = turnInto(
        from,
        0,
        point.x - from[0]!,
        point.y - from[1]!,
        point.z - from[2]!,
      );
      return readPoint(to, 0, { x, y, z });
    },
    turn: (vector) => {
      const [x, y, z] = turnInto(from, 0, vector.x, vector.y, vector.z);
      return turnVector(to, { x, y, z }, 1);
    },
  };
}

/** How far one link has turned against another one, at least as many radians. */
function readTurned(
  before: Float64Array,
  after: Float64Array,
  a: number,
  b: number,
): number {
  const [from, to] = [before, after].map((poses) => {
    const [x, y, z, w] = poses.subarray(7 * b + 3, 7 * b + 7);
    return multiplyTurns(
      [-x!, -y!, -z!, w!],
      poses.subarray(7 * a + 3, 7 * a + 7),
    );
  });
  const [x, y, z, w] = from!;
  const [u, v, s] = multiplyTurns(to!, [-x, -y, -z, w]);
  // A turn is no more than half of pi times its chord.
  return upperProduct(Math.PI, upperHypot3(u, v, s));
}

function frameOf(poses: Float64Array, link: number): Float64Array {
  const at: number = 7 * link;
  const out: Float64Array = new Float64Array(FRAME);
  out.set(poses.subarray(at, at + 3));
  writeAttitude(
    poses[at + 3]!,
    poses[at + 4]!,
    poses[at + 5]!,
    poses[at + 6]!,
    out,
    3,
  );
  return out;
}
