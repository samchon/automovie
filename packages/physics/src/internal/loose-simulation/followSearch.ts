import type { IAutoMovieVector3 } from "@automovie/interface";

import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { FRAME } from "../influence/FRAME";
import { FRAME_BLUR } from "../influence/FRAME_BLUR";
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
 * @param contacts Whether this query also needs the transported contact manifold.
 * @returns The distance, the requested points, and the farthest that a point near both has moved against the other solid.
 * @reference [Box2D](https://github.com/erincatto/box2d), `src/contact_solver.c`: contact points are
 *   found once for a whole step, and its small steps follow them by the movement of both bodies.
 */
export function followSearch(
  one: Pick<ILooseCase, "links" | "work">,
  search: ILooseSearch,
  poses: Float64Array,
  contacts: boolean = true,
): { readonly gap: number; readonly moved: number; readonly contacts: readonly ILooseContact[] } {
  const { found: { meet: { a, b }, gap }, near, poses: before } = search;
  const { work } = one;
  work?.debit("operations");
  function still(link: number): boolean {
    for (let i = 7 * link; i < 7 * link + 7; ++i) {
      work?.debit("traversed", 2 * Float64Array.BYTES_PER_ELEMENT);
      if (before[i] !== poses[i]) return false;
    }
    return true;
  }
  const fixedA = still(a), fixedB = still(b);
  if (fixedA && fixedB) return { gap, moved: 0, contacts: contacts ? near?.contacts ?? [] : [] };
  const count = fixedA || fixedB ? 1 : 2;
  const release = work?.reserve(count * 2 * FRAME * Float64Array.BYTES_PER_ELEMENT);
  try {
    work?.debit("operations", 2 * count + (contacts ? near?.contacts.length ?? 0 : 0));
    return transport(one, search, poses, readMove(before, poses, a, fixedA), readMove(before, poses, b, fixedB), contacts);
  } finally {
    release?.();
  }
}

function transport(
  { links }: Pick<ILooseCase, "links">,
  { found: { meet: { a, b }, gap, reading }, near, poses: before }: ILooseSearch,
  poses: Float64Array,
  first: IMove,
  second: IMove,
  contacts: boolean,
): { readonly gap: number; readonly moved: number; readonly contacts: readonly ILooseContact[] } {
  // Remove the motion of one link. In that frame every point of the other
  // moves by at most its origin displacement plus reach times relative turn.
  // The old witness separation and normal must turn with the same frame.
  function reach(link: number): number {
    if (links!.faults[link] !== null) return Infinity;
    const { balls } = links!;
    const k = 4 * link;
    return upperSum(upperHypot3(balls[k], balls[k + 1], balls[k + 2]), balls[k + 3]);
  }
  const left = reach(a), right = reach(b);
  const anchor = left < right ? second : first;
  const i = 7 * (left < right ? a : b);
  const reference = anchor.carry({ x: before[i], y: before[i + 1], z: before[i + 2] });
  const slide = upperHypot3(poses[i] - reference[0], poses[i + 1] - reference[1], poses[i + 2] - reference[2]);
  const turned: number = readTurned(before, poses, a, b);
  const arm = Math.min(left, right);
  let scale = arm;
  for (const k of [7 * a, 7 * b])
    for (let j = k; j < k + 3; ++j)
      scale = Math.max(scale, Math.abs(before[j]), Math.abs(poses[j]));
  const moved = upperSum(upperSum(slide, upperProduct(arm, turned)), upperProduct(8 * FRAME_BLUR, scale));
  const one = first.carry(reading.pointA), two = second.carry(reading.pointB);
  const offset = anchor.turn({
    x: reading.pointB.x - reading.pointA.x,
    y: reading.pointB.y - reading.pointA.y,
    z: reading.pointB.z - reading.pointA.z,
  });
  const normal = anchor.turn(reading.normal);
  return {
    gap: gap + (two[0] - one[0] - offset[0]) * normal[0] +
      (two[1] - one[1] - offset[1]) * normal[1] + (two[2] - one[2] - offset[2]) * normal[2],
    moved: moved < Infinity ? moved : Infinity,
    contacts: contacts && near ? near.contacts.map(follow) : [],
  };

  function follow(contact: ILooseContact): ILooseContact {
    const [x, y, z] = contact.place;
    const [nx, ny, nz] = contact.normal;
    const half: number = contact.depth / 2;
    const from = first.carry({
      x: x + half * nx,
      y: y + half * ny,
      z: z + half * nz,
    });
    const to = second.carry({
      x: x - half * nx,
      y: y - half * ny,
      z: z - half * nz,
    });
    const normal = (isGivenByFirst(contact) ? first : second).turn({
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
  isStill: boolean,
): IMove {
  if (isStill)
    return { carry: ({ x, y, z }) => [x, y, z], turn: ({ x, y, z }) => [x, y, z] };
  const [from, to] = [frameOf(before, link), frameOf(after, link)];
  return {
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
