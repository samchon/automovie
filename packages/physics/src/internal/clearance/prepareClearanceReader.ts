import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import type { IClearanceReader } from "./IClearanceReader";
import type { IClearanceReadout } from "./IClearanceReadout";
import type { IClearanceSolid } from "./IClearanceSolid";
import type { IClearanceSurface } from "./IClearanceSurface";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { clearanceFault } from "./clearanceFault";
import { createClearanceReadout } from "./createClearanceReadout";
import { createClearanceWorkspace } from "./createClearanceWorkspace";
import { gatherClearanceSolids } from "./gatherClearanceSolids";
import { lowerSum } from "./lowerSum";
import { packSurface } from "./packSurface";
import { readBallDistance } from "./readBallDistance";
import { readGapResidual } from "./readGapResidual";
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
  scratch?: Pick<IClearanceWorkspace, "point" | "way"> & { readonly ball: IClearanceReadout },
): IClearanceReader {
  const linkCount: number = bodies.links.length;
  const solidsByLink: (readonly IClearanceSolid[] | null)[] = new Array(
    linkCount,
  ).fill(null);
  const roundnessByLink: Float64Array = new Float64Array(linkCount);
  let enclosed: Set<number> | undefined;
  function prepareWorkspace(): IClearanceWorkspace {
    const allSolids: IClearanceSolid[] = [];
    const shared: Map<AutoMoviePhysicsClearancePreparing.ILink["solids"], number> | undefined =
      (selected?.size ?? linkCount) > 1 ? new Map() : undefined;
    // Several links may use the same prepared mesh. Its corner index and
    // connectivity depend on the packed tree, never on the link's pose.
    let surfaces: Map<Float64Array, IClearanceSurface> | undefined;
    const surface: typeof packSurface = (solid, tree) => {
      const known = surfaces?.get(tree);
      if (known?.solid === solid) return known;
      const packed = packSurface(solid, tree);
      (surfaces ??= new Map()).set(tree, packed);
      return packed;
    };
    for (const link of selected ?? bodies.links.keys()) {
      const list = bodies.links[link]?.solids;
      if (!list?.length) continue;
      const first = shared?.get(list);
      if (first !== undefined) {
        solidsByLink[link] = solidsByLink[first]!;
        roundnessByLink[link] = roundnessByLink[first]!;
        if (enclosed?.has(first)) enclosed.add(link);
        continue;
      }
      shared?.set(list, link);
      const gathered: IClearanceSolid[] = gatherClearanceSolids(bodies, link, undefined, surface);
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
    return createClearanceWorkspace(allSolids, scratch);
  }
  const work: IClearanceWorkspace = prepareWorkspace();
  const ball: IClearanceReadout = scratch?.ball ?? createClearanceReadout();
  let validCache: Map<number, boolean> | null = null;

  function isValidPair(
    type: "apart" | "inside",
    a: number,
    b: number,
    placesLength: number,
  ): boolean {
    if (a < 0 || b < 0 || a >= linkCount || b >= linkCount) return false;
    if (7 * Math.max(a, b) + 7 > placesLength) return false;
    if (!solidsByLink[a] || !solidsByLink[b]) return false;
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
    screened?: AutoMoviePhysicsClearanceReading.IReading,
  ): AutoMoviePhysicsClearanceReading.IReading {
    const within: number = near === undefined ? Infinity : upperSum(gap, near);
    // A cutoff reads all three vectors. An unrestricted query may still
    // need the default witness when no distance can be represented.
    if (near === undefined) {
      ball.pointA.x = 0;
      ball.pointA.y = 0;
      ball.pointA.z = 0;
      ball.pointB.x = 0;
      ball.pointB.y = 0;
      ball.pointB.z = 0;
      ball.normal.x = 0;
      ball.normal.z = 0;
      ball.normal.y = 1;
    }
    const far: boolean =
      screened === undefined && near !== undefined &&
      readBallDistance(type, bodies.balls, a, b, places, 7 * a, 7 * b, work, ball) >= within;
    let hit: boolean = false;
    if (!far) {
      const solidsA = solidsByLink[a]!;
      const solidsB = solidsByLink[b]!;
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
        "distance",
      );
    }
    if (!hit) {
      const bounds = far ? undefined : work.best;
      const lower = far ? ball.near : type === "apart" && bounds && bounds.near !== Infinity
        ? bounds.near : within;
      return {
        distance: lower,
        near: lower,
        far: bounds?.far ?? Infinity,
        exact: false,
        pointA: screened?.pointA ?? { ...ball.pointA },
        pointB: screened?.pointB ?? { ...ball.pointB },
        normal: screened?.normal ?? { ...ball.normal },
      };
    }
    // A representable gap can be smaller than the spacing between world
    // coordinates. The lower bound may also belong to a different solid.
    const { best } = work;
    const { normal, pointA, pointB, distance } = best;
    const nearBound: number = lowerSum(best.near, -best.under);
    const farBound: number = upperSum(best.far, best.over);
    const uncertainty: number = upperSum(farBound, -nearBound);
    const geometric: number = upperSum(best.far, -best.near);
    const bounded = uncertainty > 0 && (enclosed?.has(a) || enclosed?.has(b));
    // A certified adjacent interval can straddle a subnormal rounding
    // midpoint even when a relative error allowance rounds to zero.
    const projection = best.under === 0 && best.over === 0 && work.uncertainNear >= best.far
      ? work.bestGap : undefined;
    const exact: boolean = !bounded && uncertainty < Infinity && (projection !== undefined ||
      geometric <= roundnessByLink[a]! + roundnessByLink[b]! + 4 * Number.EPSILON * Math.abs(best.near));
    if (best.exhausted && !exact) exhausted?.(uncertainty);
    const reading: AutoMoviePhysicsClearanceReading.IReading = {
      distance: bounded ? best.near : distance,
      near: nearBound,
      far: farBound,
      exact,
      pointA: screened ? Object.assign(screened.pointA, pointA) : { ...pointA },
      pointB: screened ? Object.assign(screened.pointB, pointB) : { ...pointB },
      normal: screened ? Object.assign(screened.normal, normal) : { ...normal },
    };
    if (!projection || !exact || distance === Infinity || distance === -Infinity) return reading;
    // A later pose overwrites the workspace. Keep only the immutable winning
    // projection and evaluate its low part once, on demand.
    let residual: AutoMoviePhysicsClearanceReading.IReading["residual"];
    return Object.defineProperties(reading, {
      projection: { value: projection },
      residual: {
        enumerable: true,
        get: () => {
          residual ??= readGapResidual(projection, distance);
          return residual;
        },
      },
    });
  }

  return {
    solidsByLink,
    isValidPair,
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
