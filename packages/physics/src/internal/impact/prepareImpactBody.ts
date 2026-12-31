import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import type { IFinding } from "../findings/IFinding";
import type { IImpactBody } from "./IImpactBody";
import type { IImpactMovement } from "./IImpactMovement";
import type { ISymmetricFactor } from "./ISymmetricFactor";
import { composeMass } from "./composeMass";
import { factorSymmetric } from "./factorSymmetric";
import { readFreedomRates } from "./readFreedomRates";
import { tellImpact } from "./tellImpact";

/**
 * Prepare a body for pushes: its unknown speeds and its factored mass matrix.
 *
 * A stiff freedom has no unknown speed. The links on both of its sides are one body
 * then, and the speed that they have against each other stays.
 *
 * A link without a known mass counts as the mean of the others. A movement behind which
 * nothing has mass is held as it was, because no push would find a resistance there.
 *
 * @param index Number of the body in the request, for a finding.
 * @param origin The common point of all moments, metres.
 * @param told What is wrong. It is added to.
 * @returns `null` when no push can change the body.
 */
export function prepareImpactBody(
  source: AutoMoviePhysicsImpact.IBody,
  index: number,
  origin: IAutoMovieVector3,
  told: IFinding[],
): IImpactBody | null {
  const { links, freedoms, root } = source;
  let movements: readonly IImpactMovement[] = [
    ...(root === "answers"
      ? [0, 1, 2, 3, 4, 5].map((axis) => {
          const unit: IAutoMovieVector3 = AutoMovieGeometryVector3.create(axis % 3 === 0 ? 1 : 0, axis % 3 === 1 ? 1 : 0, axis % 3 === 2 ? 1 : 0);
          return {
            link: 0, last: links.length - 1, freedom: -1,
            turn: axis < 3 ? unit : AutoMovieGeometryVector3.create(), way: axis < 3 ? AutoMovieGeometryVector3.create() : unit,
          };
        })
      : []),
    ...freedoms.flatMap(({ link, last, turns, axis, place, state }, freedom) => (state === "stiff" ? [] : [{
      link, last, freedom,
      turn: turns ? axis : AutoMovieGeometryVector3.create(),
      way: turns ? AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.subtract(place, origin), axis) : axis,
    }])),
  ];
  const unknown: number[] = [];
  let total: number = 0;
  let count: number = 0;
  let cover: Int32Array | undefined;
  let moving: number = 0;
  for (let at: number = 0; at < links.length; ++at) {
    const { mass } = links[at]!;
    // Only missing masses need the union of the moving subtrees. Differences
    // also work for overlapping movements supplied outside preorder.
    if (mass === null && root !== "answers" && cover === undefined) {
      cover = new Int32Array(links.length + 1);
      for (const { link, last } of movements) {
        if (last < at) continue;
        ++cover[Math.max(at, link)]!;
        --cover[last + 1]!;
      }
    }
    if (cover) moving += cover[at]!;
    if (mass !== null) {
      total += mass;
      ++count;
    } else if (root === "answers" || moving > 0) unknown.push(at);
  }
  let weighed: AutoMoviePhysicsImpact.IBody = source;
  if (unknown.length > 0) {
    const mean: number = count > 0 ? total / count : UNKNOWN;
    const filled = links.slice();
    for (const at of unknown) filled[at] = { ...links[at]!, mass: mean };
    weighed = { ...source, links: filled };
    told.push(tellImpact(
      ["bodies", index],
      "missing", [index, ...unknown], "The mass of each link that answers an impact",
      `Link ${unknown.join(" and ")} of body ${index} has to answer the impact and has no mass. It counts as ${mean} kilograms${count > 0 ? ", the mean of the other links" : ""}.`,
      "State the mass of the link, or let this side go on as it was.",
    ));
  }
  const factored = factorSymmetric(
    composeMass(weighed.links, movements, origin),
    movements.length,
    buildMovementParents(movements),
  );
  const held: Set<number> = new Set();
  for (const row of factored.dropped) held.add(movements[row]!.link);
  if (factored.dropped.length > 0)
    movements = factored.kept.map((row) => movements[row]!);
  const mass: ISymmetricFactor = factored;
  if (held.size > 0)
    told.push(tellImpact(
      ["bodies", index],
      "range", [index, ...held], "A mass or an inertia behind each movement",
      `A movement of link ${[...held].join(" and ")} of body ${index} moves nothing that has mass, or no more than the movements before it. No push changes that movement.`,
      "Give the link a mass and an inertia, or make the joint stiff.",
    ));
  if (movements.length === 0) return null;
  return {
    source: weighed,
    movements,
    mass,
    rates: readFreedomRates(source),
    push: new Float64Array(movements.length),
    change: new Float64Array(movements.length),
  };
}

/**
 * SI unit-mass stand-in (`1 kg`) substituted only when a body's link declares
 * neither mass nor volume-bearing solids; always reported via a `"missing"`
 * finding above. Against kinematic obstacles the post-impact velocity outcome
 * is independent of mass.
 */
const UNKNOWN: number = 1;

/**
 * Build the branch-induced ancestor parent array in O(N) via an active-ancestor stack
 * when `movements` form nested top-down link subtrees; returns `undefined` if any pair
 * is non-nested or out of DFS preorder.
 */
function buildMovementParents(
  movements: readonly IImpactMovement[],
): Int32Array | undefined {
  const count: number = movements.length;
  if (count === 0) return undefined;
  const parents: Int32Array = new Int32Array(count).fill(-1);
  const stack: number[] = [];
  let closedLast: number = -1;
  for (let i: number = 0; i < count; ++i) {
    const mi: IImpactMovement = movements[i]!;
    if (mi.link > mi.last) return undefined;
    while (stack.length > 0 && movements[stack[stack.length - 1]!]!.last < mi.link) {
      const done: number = stack.pop()!;
      const doneLast: number = movements[done]!.last;
      if (doneLast > closedLast) closedLast = doneLast;
    }
    if (stack.length > 0) {
      const p: number = stack[stack.length - 1]!;
      const mp: IImpactMovement = movements[p]!;
      if (mp.link > mi.link || mi.last > mp.last) return undefined;
      if (mi.link <= closedLast) return undefined;
      parents[i] = p;
    } else if (mi.link <= closedLast) {
      return undefined;
    }
    stack.push(i);
  }
  return parents;
}
