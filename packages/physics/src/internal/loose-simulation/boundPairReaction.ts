import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { lowerSum } from "../clearance/lowerSum";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseMeet } from "./ILooseMeet";

type IPart = AutoMoviePhysicsLooseSimulation.IPart;

/**
 * Bound the net impulse on each ordered pair of parts in newton seconds.
 *
 * Sum momentum over a set of free bodies. Internal reactions cancel. An
 * event pair that is the only way out of this set carries the net reaction.
 * A cycle can hide opposing impulses and gives no such bound.
 */
export function boundPairReaction(
  { solids, rigids, work }: ILooseCase,
  meets: readonly ILooseMeet[],
  scale: number,
): (a: IPart, b: IPart) => number {
  function same(part: IPart, other: IPart): boolean {
    return part.body === other.body && part.link === other.link && part.loose === other.loose;
  }
  function matches(meet: ILooseMeet, a: IPart, b: IPart): boolean {
    return same(solids[meet.a].part, a) && same(solids[meet.b].part, b);
  }
  function key(a: IPart, b: IPart): string {
    return `${a.body}/${a.link}/${a.loose}/${b.body}/${b.link}/${b.loose}`;
  }
  let paths: Map<string, number> | undefined;
  function indexPaths(): Map<string, number> {
    // All prescribed supports meet at a common outside vertex. Distinct
    // events on the same two bodies form parallel edges, even at one foot.
    const graph = new Map<number, IVertex>();
    function vertex(index: number): IVertex {
      const found = graph.get(index);
      if (found) return found;
      const mass = index < 0 ? 0 : rigids[index]!.mass;
      const node: IVertex = { edges: [], next: 0, order: 0, low: 0, mass, lower: mass };
      graph.set(index, node);
      return node;
    }
    const outside = vertex(-1);
    const result = new Map<string, number>();
    for (const meet of meets) {
      work?.debit("operations");
      const left = solids[meet.a], right = solids[meet.b];
      const event = key(left.part, right.part);
      if (result.has(event)) continue;
      result.set(event, Infinity);
      const a = vertex(left.rigid);
      const b = vertex(right.rigid);
      a.edges.push({ event, to: b });
      b.edges.push({ event, to: a });
    }
    // Depth first order, with an explicit stack for long chains. A child
    // can reach an ancestor without its parent edge iff low <= parent.order.
    let order = 0;
    for (const root of graph.values()) {
      if (root.order) continue;
      root.order = ++order;
      root.low = root.order;
      const stack = [root];
      const bridges: IVertex[] = [];
      while (stack.length) {
        const node = stack[stack.length - 1]!;
        const edge = node.edges[node.next++];
        if (edge) {
          work?.debit("operations");
          if (edge.event === node.via) continue;
          const child = edge.to;
          if (child.order) node.low = Math.min(node.low, child.order);
          else {
            child.order = ++order;
            child.low = child.order;
            child.via = edge.event;
            stack.push(child);
          }
          continue;
        }
        stack.pop();
        if (!stack.length) break;
        const parent = stack[stack.length - 1]!;
        if (node.low > parent.order) bridges.push(node);
        parent.low = Math.min(parent.low, node.low);
        parent.mass = upperSum(parent.mass, node.mass);
        parent.lower = lowerSum(parent.lower, node.lower);
      }
      for (const node of bridges) {
        // The outside vertex is always visited first, so only a detached
        // component may also use the complementary set of bodies.
        const other = root === outside || root.mass === Infinity
          ? Infinity : upperSum(root.mass, -node.lower);
        result.set(node.via!, Math.min(node.mass, other));
      }
    }
    return result;
  }
  return (a, b) => {
    let mass: number;
    if (meets.length > 1) {
      paths ??= indexPaths();
      mass = paths.get(key(a, b)) ?? Infinity;
    } else {
      const meet = meets[0];
      if (!meet || !matches(meet, a, b)) return Infinity;
      const i = solids[meet.a].rigid, j = solids[meet.b].rigid;
      mass = Math.min(i < 0 ? Infinity : rigids[i].mass, j < 0 ? Infinity : rigids[j].mass);
    }
    if (!(mass > 0 && mass < Infinity)) return Infinity;
    return upperProduct(scale, AutoMovieGeometryMath.adjacentFloat64(Math.sqrt(mass), true));
  };
}

/** One free root or the common outside of the reaction graph. */
interface IVertex {
  readonly edges: { event: string; to: IVertex }[];
  next: number;
  order: number;
  low: number;
  mass: number;
  lower: number;
  via?: string;
}
