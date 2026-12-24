import { AutoMovieGeometryPriorityQueueOperations } from "@automovie/geometry";

import type { IWayLayer } from "./IWayLayer";
import type { IWaySearch } from "./IWaySearch";
import type { IWaySite } from "./IWaySite";
import { WAY_STEPS } from "./WAY_STEPS";
import { isClearMove } from "./isClearMove";
import { readLayerPose } from "./readLayerPose";

/** Values of one departure. */
const SIDE: number = 2 * WAY_STEPS + 1;
/** States of one layer. */
const SIZE: number = SIDE ** 2 * SIDE;
/**
 * Find the cheapest way through layers of time, whose first and last pose are on the
 * declared way.
 *
 * A state is a layer with whole steps of both shifts and of the free departure. A move
 * goes to the next layer and changes each of them by one step at most. The cost of the
 * steps back to no departure is never too high and falls by no more than a move costs, so
 * a state is final when it is first taken. Poses are dear, so a state and the move to it
 * are read only when they are taken, and all moves to a state stay in the queue until one
 * of them is clear.
 *
 * @reference Hart, Nilsson, Raphael (1968), A formal basis for the heuristic
 *   determination of minimum cost paths, IEEE Transactions on Systems Science and
 *   Cybernetics 4(2), 100-107.
 * @reference Cohen, Phillips, Likhachev (2014), Planning single-arm manipulations with
 *   n-arm robots, Robotics: Science and Systems X.
 * @param sites One for each layer, in the order of time.
 * @returns One pose for each layer, or `null` when no way was found.
 */
export function searchLayers(
  search: IWaySearch,
  sites: readonly IWaySite[],
): readonly IWayLayer[] | null {
  const { extent, free } = sites[0]!;
  const length: number = extent / WAY_STEPS;
  const changes: readonly number[] = [-1, 0, 1];
  const turns: readonly number[] = free === null ? [0] : changes;
  const none: Float64Array = new Float64Array(search.ease.length);
  /** The layer of each state that was read, or `null` when it has no clear pose. */
  const read: Map<number, IWayLayer | null> = new Map();
  /** Each final state with the one before it. */
  const final: Map<number, number> = new Map();
  const open: AutoMovieGeometryPriorityQueueOperations.IBinaryMinHeap<IWayMove> = AutoMovieGeometryPriorityQueueOperations.createBinaryMinHeap(
    isBefore,
  );
  open.push({ state: numberOf(0, [0, 0, 0]), from: -1, cost: 0, sum: 0 });
  while (open.size() > 0 && !search.spent) {
    const { state, from, cost } = open.pop();
    if (final.has(state)) continue;
    const before: IWayLayer | null = from === -1 ? null : read.get(from)!;
    const layer: IWayLayer | null = readState(state, before);
    if (
      layer === null ||
      (before !== null &&
      !isClearMove(search, before, layer))
    )
      continue;
    final.set(state, from);
    const next: number = Math.floor(state / SIZE) + 1;
    if (next === sites.length) return gather(state);
    // Further out the way back to no departure takes more layers than are left.
    const most: number = Math.min(WAY_STEPS, sites.length - 1 - next);
    for (const first of changes)
      for (const second of changes)
        for (const third of turns) {
          const steps: readonly number[] = [
            layer.steps[0]! + first,
            layer.steps[1]! + second,
            layer.steps[2]! + third,
          ];
          if (steps.some((step) => Math.abs(step) > most)) continue;
          const to: number = numberOf(next, steps);
          if (final.has(to) || read.get(to) === null) continue;
          const reached: number = cost +
            STEP * (first ** 2 +
            second ** 2 +
            third ** 2) +
            steps.reduce((
            sum,
            step,
          ) => sum + step ** 2, 0);
          open.push({
            state: to,
            from: state,
            cost: reached,
            sum: reached + STEP * steps.reduce((sum, step) => sum + Math.abs(step), 0),
          });
        }
  }
  return null;

  function readState(
    state: number,
    before: IWayLayer | null,
  ): IWayLayer | null {
    const known: IWayLayer | null | undefined = read.get(state);
    if (known !== undefined) return known;
    const site: IWaySite = sites[Math.floor(state / SIZE)]!;
    const rest: number = state % SIZE;
    const steps: readonly number[] = [Math.floor(rest / SIDE ** 2), Math.floor(rest / SIDE) % SIDE, rest % SIDE].map(
      (place) => place - WAY_STEPS,
    );
    const wanted: readonly number[] = (free === null ? steps.slice(0, 2) : steps).map(
      (step) => step * length,
    );
    const pose: Float64Array | null = readLayerPose(
      search,
      site,
      wanted,
      length / 2,
      before === null ? none : before.pose,
    );
    const layer: IWayLayer | null = pose === null
      ? null
      : { site, steps, pose };
    read.set(state, layer);
    return layer;
  }

  function gather(last: number): readonly IWayLayer[] {
    const way: IWayLayer[] = [];
    for (let state: number = last; state !== -1; state = final.get(state)!)
      way.push(read.get(state)!);
    return way.reverse();
  }

  function numberOf(layer: number, steps: readonly number[]): number {
    return layer * SIZE +
      steps.reduce((sum, step) => sum * SIDE + step + WAY_STEPS, 0);
  }

  /** The least sum, then the one that is further on, then the lower number. */
  function isBefore(a: IWayMove, b: IWayMove): boolean {
    if (a.sum !== b.sum) return a.sum < b.sum;
    if (a.cost !== b.cost) return a.cost > b.cost;
    return a.state === b.state ? a.from < b.from : a.state < b.state;
  }
}

/** Cost of one step against that of standing one step beside the declared way for a layer. It is more than all standing of a way costs together. */
const STEP: number = 65536;

/** A move to a state. */
interface IWayMove {
  readonly state: number;
  /** The state from which it comes, or -1. */
  readonly from: number;
  /** Cost up to the state. */
  readonly cost: number;
  /** The same with the least cost that is left. */
  readonly sum: number;
}
