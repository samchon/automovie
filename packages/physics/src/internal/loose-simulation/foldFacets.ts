import {
  AutoMovieGeometrySolidVector,
  AutoMovieGeometryDisjointSetOperations,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IFabricCurvature } from "../garment-fabric/IFabricCurvature";
import type { IFabricSide } from "../garment-fabric/IFabricSide";
import { prepareFabricCurvature } from "../garment-fabric/prepareFabricCurvature";
import type { ILooseFacet } from "./ILooseFacet";
import type { ILooseFold } from "./ILooseFold";
import type { ILooseMate } from "./ILooseMate";
import type { ILooseSheet } from "./ILooseSheet";
import { readFold } from "./readFold";
import { readSide } from "./readSide";
import { squared } from "./squared";

const { cross, dot, sub } = AutoMovieGeometrySolidVector;

/** Share of a side by which the ends of one that two triangles have in common may differ. It is rounding. */
const SAME: number = 1 / 1_073_741_824;

/**
 * Cosine beyond which two triangles lie in one bend, 60 degrees. A sharper one is a fold, over which no curvature goes on.
 *
 * The curvature takes the angle `θ` between two triangles for the jump `2 tan(θ / 2)` of the slope across their side. At
 * 60 degrees the two differ by a tenth, 1.047 against 1.155, and more beyond. The limit has no unit, so no rescaling changes
 * it, and it acts only on triangles at a free side.
 */
const BENT: number = 1 / 2;

/**
 * List the folds of a sheet and how they make up the curvature of each triangle.
 *
 * Fit a quadratic through each triangle and the corners beyond its sides. Compare slopes at
 * the edge midpoint using the twist of each fit. At a free side the curvature of the whole
 * neighbours goes on. Where more than two triangles meet, each bends against the mean of all others.
 *
 * A clamp holds the slope at its edge, and the curvature across that edge jumps there. So only the way from
 * the edge to the middle of a free triangle bends with it, half of that between two free ones. What a held
 * triangle bends by itself is taken off the fold first, and it goes on bending with held ones alone.
 *
 * @param threads Unit direction of the first thread in each triangle.
 * @param mates Those of `pairFacets`.
 * @param flat Whether the triangles lie in flat pieces, so that a fold has no angle without strain.
 * @param stated Radians that are stated for a side, as `readRestFolds` tells them.
 * @param held Whether something holds all corners of a triangle. None is held without a list.
 * @reference Liang, Corotational Hinge-based Thin Plates/Shells, 2025, section 4.5, by
 *   `prepareFabricCurvature`: here with the axes of each triangle by itself, so that it needs no
 *   chart and no order of the corners; https://arxiv.org/abs/2502.10872
 */
export function foldFacets(
  facets: readonly ILooseFacet[],
  threads: readonly AutoMovieVector3Tuple[],
  mates: readonly (readonly ILooseMate[])[],
  flat: boolean,
  stated: (a: number, b: number) => number | null = () => null,
  held: readonly boolean[] = [],
): Pick<ILooseSheet, "folds" | "curvatures"> {
  const folds: ILooseFold[] = [];
  const rigid: readonly boolean[] = facets.map((_, facet) => held[facet] === true);
  /** The triangles with which each one bends at each side. A held one does so with held ones alone. */
  const partners: readonly (readonly ILooseMate[])[] = mates.map(
    (own, side) => (rigid[Math.floor(side / 3)]
      ? own.filter(({ facet }) => rigid[facet])
      : own),
  );
  /** The folds with them, and by which sign they count there. */
  const uses: { readonly fold: number; readonly sign: number }[][] = mates.map(
    () => [],
  );
  const joined: [number, number][] = [];
  for (const [side, own] of mates.entries()) {
    const [facet, corner]: [number, number] = [Math.floor(side / 3), side % 3];
    const one: ILooseFacet = facets[facet];
    for (const { facet: other, corner: start, against } of own) {
      if (other < facet) continue;
      const beyond: ILooseFacet = facets[other];
      const [a, b, c, d]: readonly AutoMovieVector3Tuple[] = [
        one.corners[corner],
        one.corners[(corner + 1) % 3],
        one.corners[(corner + 2) % 3],
        beyond.corners[(start + 2) % 3],
      ];
      const turned: number | null = stated(
        one.points[corner],
        one.points[(corner + 1) % 3],
      );
      if (!rigid[facet] || rigid[other])
        uses[side].push({ fold: folds.length, sign: 1 });
      if (!rigid[other] || rigid[facet])
        uses[3 * other + start].push({
          fold: folds.length,
          sign: against ? -1 : 1,
        });
      folds.push({
        points: [
          one.points[corner],
          one.points[(corner + 1) % 3],
          one.points[(corner + 2) % 3],
          beyond.points[(start + 2) % 3],
        ],
        // `readFold` counts a turn away from the side of the normal.
        angle: turned !== null ? 0 - turned : flat ? 0 : readFold(a, b, c, d),
      });
      if (!flat) continue;
      // Two triangles are of one piece when they lie side by side in its plane.
      const ends: readonly AutoMovieVector3Tuple[] = [
        beyond.corners[start],
        beyond.corners[(start + 1) % 3],
      ];
      const { length, inward } = readSide(one, corner);
      const off: number = [a, b].reduce((sum, end, k) => {
        const way: AutoMovieVector3Tuple = sub(end, ends[against ? k : 1 - k]);
        return sum + dot(way, way);
      }, 0);
      if (off <= squared(SAME * length) && dot(sub(d, a), inward) < 0)
        joined.push([facet, other]);
    }
  }

  const frames: readonly (readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple])[] = facets.map(
    ({ normal }, facet) => [threads[facet], cross(normal, threads[facet])],
  );
  const stencils: readonly (readonly IFabricSide[])[] = facets.map((
    one,
    facet,
  ) => (one.area === 0 ? [] : [0, 1, 2].map((
    corner,
  ): IFabricSide => {
    const { length, way, along, height } = readSide(one, corner);
    const own: readonly ILooseMate[] = partners[3 * facet + corner];
    const [x, y]: readonly number[] = frames[facet].map((axis) => dot(way, axis));
    const side: IFabricSide = { opposite: -1, length, x, y, along, height };
    if (own.length === 0) return side;
    const sums: [number, number, number] = [0, 0, 0];
    let clamped: number = 0;
    for (const { facet: other, corner: start, against } of own) {
      const beyond = readSide(facets[other], start);
      // The neighbour counts along its own side from the other end.
      sums[0] += beyond.length;
      sums[1] += against ? beyond.length - beyond.along : beyond.along;
      sums[2] += beyond.height;
      if (rigid[other] && !rigid[facet]) clamped += beyond.height;
    }
    const [long, beside, high]: readonly number[] = sums.map((sum) => sum / own.length);
    return {
      ...side,
      ...(clamped > 0 && { held: clamped / own.length }),
      bend: 3 * facet + corner,
      neighbor: { opposite: -1, length: long, x: -x, y: -y, along: beside, height: high },
    };
  })));
  const whole: readonly boolean[] = stencils.map(
    (stencil) => stencil.length > 0 && stencil.every(({ neighbor }) => neighbor),
  );
  /** How the sides make up the curvature of each triangle, as far as it is known. */
  const curved: (readonly IFabricCurvature[])[] = facets.map(() => []);

  const pieces: readonly number[] = flat
    ? AutoMovieGeometryDisjointSetOperations.labelDisjointSet(facets.length, joined)
    : facets.map(() => 0);
  const around: Map<number, number[]> = new Map();
  for (const [facet, { points }] of facets.entries()) {
    if (!whole[facet]) continue;
    for (const point of points)
      around.set(point, [...(around.get(point) ?? []), facet]);
  }
  /** Write the curvature of a neighbour in the axes of a triangle, turned into its plane by the least turn. */
  function carry(from: number, to: number): IFabricCurvature[] | null {
    const cosine: number = dot(facets[from].normal, facets[to].normal);
    if (pieces[from] !== pieces[to] || Math.abs(cosine) <= BENT) return null;
    const sign: number = cosine < 0 ? -1 : 1;
    const between: AutoMovieVector3Tuple = [0, 1, 2].map(
      (axis) => facets[to].normal[axis] + sign * facets[from].normal[axis],
    ) as AutoMovieVector3Tuple;
    const [[a, c], [b, d]]: readonly (readonly number[])[] = frames[from].map((
      axis,
    ) => {
      const lean: number = dot(facets[to].normal, axis) / (1 + Math.abs(cosine));
      const turned: AutoMovieVector3Tuple = [0, 1, 2].map((k) => axis[k] - lean * between[k]) as AutoMovieVector3Tuple;
      return frames[to].map((own) => dot(own, turned));
    });
    return curved[from].map(({ bend, xx, xy, yy }) => ({
      bend,
      xx: sign * (a * a * xx + 2 * a * b * xy + b * b * yy),
      xy: sign * (a * c * xx + (a * d + b * c) * xy + b * d * yy),
      yy: sign * (c * c * xx + 2 * c * d * xy + d * d * yy),
    }));
  }

  /** List the curvatures that go on into a triangle over a free side. None does so over the edge of a clamp. */
  function listNear(facet: number): IFabricCurvature[][] {
    const near: readonly number[] = [
      ...new Set(facets[facet].points.flatMap((point) => around.get(point) ?? [])),
    ].filter((other) => rigid[other] === rigid[facet]).sort((a, b) => a - b);
    return near.flatMap((other) => {
      const own: IFabricCurvature[] | null = carry(other, facet);
      return own ? [own] : [];
    });
  }

  /** Take off the folds at a clamp what the held triangles there bend by themselves, each over half of its height. */
  function easeClamps(
    facet: number,
    own: readonly IFabricCurvature[],
  ): readonly IFabricCurvature[] {
    if (rigid[facet]) return own;
    const eased: IFabricCurvature[] = [];
    for (let side: number = 3 * facet; side < 3 * facet + 3; ++side) {
      const turn: IFabricCurvature | undefined = own.find(({ bend }) => bend === side);
      if (!turn) continue;
      for (const { facet: other, corner, against } of partners[side]) {
        if (!rigid[other]) continue;
        const { way, height } = readSide(facets[other], corner);
        const [x, y]: readonly number[] = frames[other].map((axis) => dot(way, axis));
        // Two that are wound against each other count a bend by opposite signs.
        const by: number = ((against ? 1 : -1) * height) / (2 * partners[side].length);
        for (const { bend, xx, xy, yy } of curved[other]) {
          const jump: number = by * (y * y * xx - 2 * x * y * xy + x * x * yy);
          eased.push({ bend, xx: jump * turn.xx, xy: jump * turn.xy, yy: jump * turn.yy });
        }
      }
    }
    return eased.length > 0 ? [...own, ...eased] : own;
  }

  // The held triangles tell what the folds at a clamp have over, and the whole ones what goes on over a free side.
  for (const firm of [true, false])
    for (const complete of [true, false])
      for (const [facet, stencil] of stencils.entries())
        if (stencil.length > 0 && rigid[facet] === firm && whole[facet] === complete)
          curved[facet] = easeClamps(
            facet,
            prepareFabricCurvature(stencil, facet, [], complete ? [] : listNear(facet)),
          );

  /**
   * Read the normal slopes on the two sides of a fold at the same place.
   *
   * In the axes of the edge, the opposite corners project to s and t. A single quadratic
   * accounts for their offset by (s - t) Kxy. Two adjoining patches can twist differently.
   * At the midpoint m their contribution is (s - m) Kxy + (m - t) K'xy instead. Moving the
   * difference to the measured jump preserves every quadratic and shares the moment between
   * both patches. Without it a change of diagonal can release a uniform bending moment.
   */
  function centreJumps(facet: number, own: readonly IFabricCurvature[]): readonly IFabricCurvature[] {
    if (rigid[facet]) return own;
    const changes: IFabricCurvature[] = [];
    for (const [corner, side] of stencils[facet]!.entries()) {
      const adjacent = partners[3 * facet + corner]!;
      if (adjacent.length !== 1 || side.neighbor === undefined) continue;
      const { facet: other, corner: start } = adjacent[0]!;
      const offset: number = (side.neighbor.along / side.neighbor.length - 0.5) * ((side.length + side.neighbor.length) / 2);
      if (Math.abs(offset) <= SAME * side.length) continue;
      const turn = own.find(({ bend }) => bend === side.bend);
      if (!turn) continue;
      const before: number = changes.length;
      // Keep the one-patch stencil if extrapolating either twist to the midpoint
      // would amplify the largest angular perturbation of its folds.
      if (!addTwist(side, own, offset, turn) ||
          !addTwist(stencils[other]![start]!, curved[other]!, -offset, turn))
        changes.length = before;
    }
    return changes.length === 0 ? own : [...own, ...changes];

    function addTwist(
      { x, y }: IFabricSide,
      shares: readonly IFabricCurvature[],
      distance: number,
      turn: IFabricCurvature,
    ): boolean {
      let gain: number = 0;
      for (const { bend, xx, xy, yy } of shares) {
        const twist: number = x * y * (yy - xx) + (x * x - y * y) * xy;
        const change: number = distance * twist;
        gain += Math.abs(change);
        if (gain > 1) return false;
        if (change !== 0)
          changes.push({ bend, xx: change * turn.xx, xy: change * turn.xy, yy: change * turn.yy });
      }
      return true;
    }
  }

  const curvatures: readonly (readonly ILooseSheet.ICurvature[])[] = curved.map((own, facet) => {
    const shares = centreJumps(facet, own);
    const sums: Map<number, [number, number, number]> = new Map();
    for (const { bend, xx, xy, yy } of shares)
      for (const { fold, sign } of uses[bend]) {
        const sum: [number, number, number] = sums.get(fold) ?? [0, 0, 0];
        for (const [k, value] of [xx, xy, yy].entries())
          sum[k] += (sign * value) / uses[bend].length;
        sums.set(fold, sum);
      }
    return [...sums].sort(([a], [b]) => a - b).map(([fold, [xx, xy, yy]]) => ({ fold, xx, xy, yy }));
  });
  return { folds, curvatures };
}
