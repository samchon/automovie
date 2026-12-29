import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import type { IClearanceReader } from "./IClearanceReader";
import type { IClearanceReadout } from "./IClearanceReadout";
import type { IClearanceSolid } from "./IClearanceSolid";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { clearanceFault } from "./clearanceFault";
import { createClearanceReadout } from "./createClearanceReadout";
import { createClearanceWorkspace } from "./createClearanceWorkspace";
import { gatherClearanceSolids } from "./gatherClearanceSolids";
import { readBallDistance } from "./readBallDistance";
import { readLinkDistance } from "./readLinkDistance";
import { upperSum } from "./upperSum";

/**
 * Prepare a reusable clearance reader for one set of prepared bodies.
 *
 * Solids, cylinder-prism roundness spreads, and the call-local GJK/EPA
 * workspace are staged once and reused across repeated pose queries, while
 * passing `gap + near` as the pruning bound whenever `near` is given.
 */
export function prepareClearanceReader(
  bodies: AutoMoviePhysicsClearancePreparing.IPrepared,
  selected?: ReadonlySet<number>,
  deferWorkspace: boolean = false,
): IClearanceReader {
  const linkCount: number = bodies.links.length;
  const solidsByLink: (readonly IClearanceSolid[] | null)[] = new Array(
    linkCount,
  ).fill(null);
  const roundnessByLink: Float64Array = new Float64Array(linkCount);
  let enclosed: Set<number> | undefined;
  const allSolids: IClearanceSolid[] = [];
  for (const link of selected ?? bodies.links.keys()) {
    if (!bodies.links[link]?.solids.length) continue;
    const gathered: IClearanceSolid[] = gatherClearanceSolids(bodies, link);
    solidsByLink[link] = gathered;
    let spread: number = 0;
    for (const solid of gathered) {
      allSolids.push(solid);
      if (solid.type === "convex" && solid.enclosure)
        (enclosed ??= new Set()).add(link);
      if (solid.type === "convex" && solid.spread > spread)
        spread = solid.spread;
    }
    roundnessByLink[link] = spread;
  }
  // A one-shot query with a cutoff may finish at the enclosing balls.
  // Prepared readers still allocate all their scratch before the first pose.
  let work = deferWorkspace ? undefined : createClearanceWorkspace(allSolids);
  const ballWork: Pick<IClearanceWorkspace, "point" | "way"> = work ?? {
    point: new Float64Array(3),
    way: new Float64Array(3),
  };
  const ball: IClearanceReadout = createClearanceReadout();
  let validCache: Map<number, boolean> | null = null;

  function isValidPair(
    type: "apart" | "inside",
    a: number,
    b: number,
    placesLength: number,
  ): boolean {
    if (a < 0 || b < 0 || a >= linkCount || b >= linkCount) return false;
    if (7 * Math.max(a, b) + 7 > placesLength) return false;
    const solidsA = solidsByLink[a];
    const solidsB = solidsByLink[b];
    if (!solidsA || !solidsB) return false;
    const key: number = ((type === "inside" ? 1 : 0) * linkCount +
      a) * linkCount +
      b;
    const cached: boolean | undefined = validCache?.get(key);
    if (cached !== undefined) return cached;
    const ok: boolean =
      clearanceFault(type, bodies.links[a]!.solids, bodies.links[b]!.solids) ===
      null;
    validCache ??= new Map();
    validCache.set(key, ok);
    return ok;
  }

  function readPair(
    type: "apart" | "inside",
    a: number,
    b: number,
    gap: number,
    places: Float64Array,
    near?: number,
    exhausted?: (uncertainty: number) => void,
  ): AutoMoviePhysicsClearanceReading.IReading {
    const within: number = near === undefined ? Infinity : upperSum(gap, near);
    // Reset call-local ball scratch before each pair so no prior witness can leak.
    ball.near = Infinity;
    ball.far = Infinity;
    ball.pointA.x = 0;
    ball.pointA.y = 0;
    ball.pointA.z = 0;
    ball.pointB.x = 0;
    ball.pointB.y = 0;
    ball.pointB.z = 0;
    ball.normal.x = 0;
    ball.normal.y = 1;
    ball.normal.z = 0;
    const solidsA = solidsByLink[a]!;
    const solidsB = solidsByLink[b]!;
    const far: boolean =
      near !== undefined &&
      readBallDistance(type, bodies.balls, a, b, places, 7 * a, 7 * b, ballWork, ball) >= within;
    let hit: boolean = false;
    if (!far) {
      work ??= createClearanceWorkspace(allSolids, ballWork);
      const skipBall: boolean =
        near !== undefined &&
        type === "apart" &&
        solidsA.length === 1 &&
        solidsB.length === 1;
      hit = readLinkDistance(
        type,
        solidsA,
        7 * a,
        solidsB,
        7 * b,
        places,
        within,
        work,
        skipBall,
      );
    }
    if (!hit || work === undefined)
      return {
        distance: far ? ball.near : within,
        exact: false,
        pointA: { ...ball.pointA },
        pointB: { ...ball.pointB },
        normal: { ...ball.normal },
      };
    // A representable gap can be smaller than the spacing between world
    // coordinates. The lower bound may also belong to a different solid.
    const { best } = work;
    const { normal, pointA, pointB, distance } = best;
    const uncertainty: number = best.far - best.near;
    const bounded = uncertainty > 0 && (enclosed?.has(a) || enclosed?.has(b));
    const exact: boolean = !bounded && uncertainty <=
      roundnessByLink[a]! + roundnessByLink[b]! + 4 * Number.EPSILON * Math.abs(best.near);
    if (best.exhausted && !exact) exhausted?.(uncertainty);
    return {
      distance: bounded ? best.near : distance,
      exact,
      pointA: { ...pointA },
      pointB: { ...pointB },
      normal: { ...normal },
    };
  }

  return {
    readPair,
    readBatch: (pairs, places, near, exhausted) => {
      const limit: number | undefined = near !== undefined && near >= 0
        ? near
        : undefined;
      const out: (AutoMoviePhysicsClearanceReading.IReading | null)[] =
        new Array(pairs.length);
      for (let i: number = 0; i < pairs.length; ++i) {
        const pair = pairs[i]!;
        out[i] = isValidPair(pair.type, pair.a, pair.b, places.length)
          ? readPair(
              pair.type,
              pair.a,
              pair.b,
              pair.gap,
              places,
              limit,
              exhausted ? (uncertainty) => exhausted(i, uncertainty) : undefined,
            )
          : null;
      }
      return out;
    },
  };
}
