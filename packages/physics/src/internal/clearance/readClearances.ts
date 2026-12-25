import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import type { IClearanceReadout } from "./IClearanceReadout";
import type { IClearanceSolid } from "./IClearanceSolid";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { clearanceFault } from "./clearanceFault";
import { clearanceFinding } from "./clearanceFinding";
import { createClearanceReadout } from "./createClearanceReadout";
import { createClearanceWorkspace } from "./createClearanceWorkspace";
import { gatherClearanceSolids } from "./gatherClearanceSolids";
import { readBallDistance } from "./readBallDistance";
import { readLinkDistance } from "./readLinkDistance";

/** Read each pair at one pose. A pair without a distance is named and has no reading. */
export function readClearances({
  bodies,
  pairs,
  places,
  near,
}: AutoMoviePhysicsClearanceReading.IProps): IAutoMovieStagingResult<
  readonly AutoMoviePhysicsClearanceReading.IReading[],
  readonly (AutoMoviePhysicsClearanceReading.IReading | null)[]
> {
  const producer: string = "AutoMoviePhysicsClearanceReading.read";
  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  const nearInvalid: boolean = near !== undefined && (Number.isNaN(near) || near < 0);
  if (near !== undefined && nearInvalid)
    errors.push(clearanceFinding(producer, {
      kind: "range",
      segments: ["near"],
      value: near,
      expected: "A non-negative distance or Infinity",
      reason: `The near limit is ${near}, which is negative or not a number.`,
      fix: "Give a non-negative near distance, or omit it.",
    }));
  if (places.length < 7 * bodies.links.length)
    errors.push(clearanceFinding(producer, {
      kind: "range",
      segments: ["places"],
      value: places.length,
      expected: `Seven numbers for each of the ${bodies.links.length} links`,
      reason: `The places have ${places.length} numbers, and ${bodies.links.length} links need ${7 * bodies.links.length}.`,
      fix: "Give the place and the attitude of every link.",
    }));
  const badLinks: Set<number> = new Set();
  const isPoseFinite = (link: number): boolean => {
    const base: number = 7 * link;
    if (base + 7 > places.length) return false;
    for (let k: number = 0; k < 7; ++k) {
      const value: number = places[base + k]!;
      if (!Number.isFinite(value)) return false;
    }
    return true;
  };
  const lost: Set<number> = new Set();
  for (const [number, { type, a, b }] of pairs.entries()) {
    if (7 * Math.max(a, b) + 7 > places.length) lost.add(number);
    const ends: readonly (AutoMoviePhysicsClearancePreparing.ILink | undefined)[] = [
      bodies.links[a],
      bodies.links[b],
    ];
    const [first, second] = ends;
    if (first === undefined || second === undefined) {
      lost.add(number);
      const wrong: number = first === undefined ? a : b;
      errors.push(clearanceFinding(producer, {
        kind: "reference",
        segments: ["pairs", number, first === undefined ? "a" : "b"],
        value: wrong,
        expected: `The number of one of the ${bodies.links.length} links`,
        reason: `Pair ${number} names link ${wrong}, and there are ${bodies.links.length} links.`,
        fix: "Name a link that was prepared.",
      }));
      continue;
    }
    if (7 * Math.max(a, b) + 7 <= places.length) {
      let finite: boolean = true;
      for (const link of [a, b]) {
        if (isPoseFinite(link)) continue;
        finite = false;
        if (badLinks.has(link)) continue;
        badLinks.add(link);
        errors.push(clearanceFinding(producer, {
          kind: "range",
          segments: ["places", link],
          value: link,
          expected: "Seven finite pose numbers for the link",
          reason: `Link ${link} has a non-finite place or attitude.`,
          fix: "Give finite place and attitude numbers for every link.",
        }));
      }
      if (!finite) {
        lost.add(number);
        continue;
      }
    }
    if (first.solids.length === 0 || second.solids.length === 0) {
      lost.add(number);
      const bare: number = first.solids.length === 0 ? a : b;
      errors.push(clearanceFinding(producer, {
        kind: "missing",
        segments: ["pairs", number, first.solids.length === 0 ? "a" : "b"],
        value: bare,
        expected: "A link with a solid",
        reason: `Link ${bare} of pair ${number} has no solid, so nothing of it is near or far.`,
        fix: "Give the link a solid, or leave the pair out.",
      }));
      continue;
    }
    const fault: string | null = clearanceFault(
      type,
      first.solids,
      second.solids,
    );
    if (fault === null) continue;
    lost.add(number);
    errors.push(
      clearanceFinding(producer, {
        kind: "unsupported",
        segments: ["pairs", number],
        value: null,
        expected: "Two links whose solids have a distance",
        reason: fault,
        fix: "State the pair with another solid, or leave it out.",
      }),
    );
  }

  const solids: Map<number, IClearanceSolid[]> = new Map();
  const spreads: Map<number, number> = new Map();
  for (const [number, { a, b }] of pairs.entries())
    for (const link of [a, b])
      if (!lost.has(number) && !solids.has(link)) {
        const gathered: IClearanceSolid[] = gatherClearanceSolids(bodies, link);
        solids.set(link, gathered);
        spreads.set(
          link,
          gathered.reduce(
            (most, solid) =>
              solid.type === "convex" ? Math.max(most, solid.spread) : most,
            0,
          ),
        );
      }
  const work: IClearanceWorkspace = createClearanceWorkspace(
    [...solids.values()].flat(),
  );
  const ball: IClearanceReadout = createClearanceReadout();
  const warnings: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  if (errors.length > 0) {
    const value: readonly (AutoMoviePhysicsClearanceReading.IReading | null)[] = pairs.map((
      pair,
      number,
    ) => (lost.has(number) ? null : read(pair, number)));
    return warnings.length === 0
      ? { success: false, value, errors }
      : { success: false, value, errors, warnings };
  }
  const value: readonly AutoMoviePhysicsClearanceReading.IReading[] = pairs.map((
    pair,
    number,
  ) => read(pair, number));
  return warnings.length === 0
    ? { success: true, value }
    : { success: true, value, warnings };

  function read(
    { type, a, b, gap }: AutoMoviePhysicsClearanceReading.IProps["pairs"][number],
    number: number,
  ): AutoMoviePhysicsClearanceReading.IReading {
    const safeNear: number | undefined = nearInvalid ? undefined : near;
    const within: number = safeNear === undefined ? Infinity : gap + safeNear;
    // Reset call-local ball scratch before each pair so no prior witness can leak.
    ball.near = Infinity;
    ball.far = Infinity;
    ball.exhausted = false;
    ball.pointA.x = 0;
    ball.pointA.y = 0;
    ball.pointA.z = 0;
    ball.pointB.x = 0;
    ball.pointB.y = 0;
    ball.pointB.z = 0;
    ball.normal.x = 0;
    ball.normal.y = 1;
    ball.normal.z = 0;
    const far: boolean = safeNear !== undefined &&
      readBallDistance(type, bodies.balls, a, b, places, ball) >= within;
    const { best } = work;
    const hit: boolean = !far &&
      readLinkDistance(type, solids.get(a)!, 7 * a, solids.get(b)!, 7 * b, places, within, work);
    if (far || !hit)
      return {
        distance: far ? ball.near : within,
        exact: false,
        pointA: { ...ball.pointA },
        pointB: { ...ball.pointB },
        normal: { ...ball.normal },
      };
    const { normal, pointA, pointB } = best;
    // A depth that is there stands for one that is only not passed.
    const apart: number = (pointB.x -
      pointA.x) * normal.x +
      (pointB.y -
      pointA.y) * normal.y +
      (pointB.z -
      pointA.z) * normal.z;
    const exact: boolean = best.far - best.near <= spreads.get(a)! + spreads.get(b)! + 4 * Number.EPSILON * Math.abs(best.near);
    if (best.exhausted && !exact)
      warnings.push({
        ...clearanceFinding(producer, {
          kind: "undecided",
          segments: ["pairs", number],
          value: best.far - best.near,
          expected: "Surface clearance refinement converged within the touch band",
          reason: `Pair ${number} exhausted its surface-distance refinement budget with an uncertainty gap of ${(best.far - best.near).toPrecision(4)} m.`,
          fix: "Subdivide the intersecting mesh faces or query with an explicit tolerance.",
        }),
        severity: "warning",
      });
    return {
      distance: apart,
      // Adding a spread and taking it away again may round.
      exact,
      pointA: { ...pointA },
      pointB: { ...pointB },
      normal: { ...normal },
    };
  }
}
