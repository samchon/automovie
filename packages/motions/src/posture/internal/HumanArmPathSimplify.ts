import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

import type { IHumanMersenneTwisterState } from "./IHumanMersenneTwisterState";
import type { IHumanMersenneTwisterDrawn } from "./IHumanMersenneTwisterDrawn";
import { prepareHumanMersenneTwisterUniformReal } from "./prepareHumanMersenneTwisterUniformReal";
import { prepareHumanMersenneTwisterUniformInt } from "./prepareHumanMersenneTwisterUniformInt";

/*
 * A sampling planner's path shortened while it stays valid: the smoothing
 * EXOTica's time-indexed RRT-Connect solver gives its path
 * (`TimeIndexedRRTConnectSolver::GetPath`, `parameters_.Smooth`,
 * github.com/ipab-slmc/exotica
 * exotations/solvers/exotica_time_indexed_rrt_connect_solver/src/time_indexed_rrt_connect.cpp
 * at commit cb0124423e7e22c0018a6ff8d5bfb0b5feee7f97, BSD-3-Clause, Copyright
 * (c) 2018, University of Edinburgh), over OMPL's path simplifier
 * (`ompl::geometric::PathSimplifier`, github.com/ompl/ompl
 * src/ompl/geometric/src/PathSimplifier.cpp at commit
 * 340bd214be6e87fe758a75e04203d665429b020f, BSD-3-Clause, Copyright (c) 2008,
 * Willow Garage, Inc.): `reduceVertices`, `collapseCloseVertices`, then
 * `reduceVertices` at most ten times more while it shortens, then the partial
 * shortcut (`partialShortcutPath`, the function EXOTica calls `shortcutPath`)
 * while it shortens, the ten passes counted together; each step only while the
 * planner's termination condition has not fired. Path cost is OMPL's default
 * objective, the path's length in the space's metric.
 */
export namespace HumanArmPathSimplify {
  /*
   * The space a path lies in, as the simplifier reads it.
   */
  export interface ISpace {
    /*
     * The metric (`StateSpace::distance`).
     */
    distance: (a: readonly number[], b: readonly number[]) => number;

    /*
     * The state a ratio of the way from one to another (`interpolate`).
     */
    interpolate: (
      a: readonly number[],
      b: readonly number[],
    ) => (u: number) => number[];

    /*
     * Whether the straight motion between two states is valid (`checkMotion`).
     */
    checkMotion: (a: readonly number[], b: readonly number[]) => boolean;
  }

  /*
   * OMPL's iteration termination condition
   * (`ompl::base::IterationTerminationCondition`,
   * src/ompl/base/terminationconditions/src/IterationTerminationCondition.cpp
   * at the same commit): it fires once it has been asked more than `max`
   * times.
   * Parameter max: How many asks it answers no to (`maxCalls_`).
   * Returns: The reader of whether the planner must stop, at how many times it
   * has been asked, this ask included (`timesCalled_`).
   */
  export function prepareFired(max: number): (calls: number) => boolean {
    return (calls: number): boolean => calls > max;
  }

  /*
   * EXOTica's smoothing of a solution path (`GetPath`, `Smooth`).
   * Parameter space: The space.
   * Parameter fired: The planner's termination condition.
   * Returns: The reader of the path's states shortened, at them, the planner's
   * generator and how many times the condition has been asked.
   */
  export function prepareSmooth(
    space: ISpace,
    fired: (calls: number) => boolean,
  ): (
    path: readonly (readonly number[])[],
    rng: IHumanMersenneTwisterState,
    calls: number,
  ) => number[][] {
    const reduceVertices: ReturnType<typeof prepareReduceVertices> =
      prepareReduceVertices(space);
    const collapseCloseVertices: ReturnType<
      typeof prepareCollapseCloseVertices
    > = prepareCollapseCloseVertices(space);
    const partialShortcutPath: ReturnType<typeof preparePartialShortcutPath> =
      preparePartialShortcutPath(space);
    return (
      path: readonly (readonly number[])[],
      rng: IHumanMersenneTwisterState,
      calls: number,
    ): number[][] => {
      let asked: number = calls;
      let states: number[][] = path.map((q: readonly number[]): number[] => [
        ...q,
      ]);
      let tryMore: boolean = false;
      let state: IHumanMersenneTwisterState = rng;
      if (!fired(++asked)) {
        const reduced: IShortened = reduceVertices(states, state);
        states = reduced.states;
        state = reduced.state;
        tryMore = reduced.shortened;
      }
      if (!fired(++asked)) states = collapseCloseVertices(states);
      let times: number = 0;
      while (times < 10 && tryMore && !fired(++asked)) {
        const reduced: IShortened = reduceVertices(states, state);
        states = reduced.states;
        state = reduced.state;
        tryMore = reduced.shortened;
        ++times;
      }
      if (!fired(++asked)) {
        const cut: IShortened = partialShortcutPath(states, state);
        states = cut.states;
        state = cut.state;
        tryMore = cut.shortened;
      } else tryMore = false;
      while (times < 10 && tryMore && !fired(++asked)) {
        const cut: IShortened = partialShortcutPath(states, state);
        states = cut.states;
        state = cut.state;
        tryMore = cut.shortened;
        ++times;
      }
      return states;
    };
  }

  /*
   * What a pass of the simplifier gives.
   */
  interface IShortened {
    /*
     * The path's states.
     */
    states: number[][];

    /*
     * Whether the pass shortened it.
     */
    shortened: boolean;

    /*
     * The generator advanced past the pass's draws.
     */
    state: IHumanMersenneTwisterState;
  }

  /*
   * `PathSimplifier::reduceVertices` at its defaults (`maxSteps` and
   * `maxEmptySteps` the state count, `rangeRatio` 0.33): the whole path joined
   * where its ends see each other, else random vertex pairs within the range
   * joined where their segment is valid.
   */
  function prepareReduceVertices(
    space: ISpace,
  ): (
    path: readonly number[][],
    rng: IHumanMersenneTwisterState,
  ) => IShortened {
    return (
      path: readonly number[][],
      rng: IHumanMersenneTwisterState,
    ): IShortened => {
      const states: number[][] = [...path];
      if (states.length < 3) return { states, shortened: false, state: rng };
      const maxSteps: number = states.length;
      const maxEmptySteps: number = states.length;
      const rangeRatio: number = 0.33;
      let result: boolean = false;
      let nochange: number = 0;
      let state: IHumanMersenneTwisterState = rng;
      if (space.checkMotion(states[0]!, states[states.length - 1]!))
        return {
          states: [states[0]!, states[states.length - 1]!],
          shortened: true,
          state,
        };
      for (
        let i: number = 0;
        i < maxSteps && nochange < maxEmptySteps;
        ++i, ++nochange
      ) {
        const count: number = states.length;
        const maxN: number = count - 1;
        const range: number = 1 + Math.floor(0.5 + count * rangeRatio);
        const first: IHumanMersenneTwisterDrawn =
          prepareHumanMersenneTwisterUniformInt(0, maxN)(state);
        let p1: number = first.value;
        const second: IHumanMersenneTwisterDrawn =
          prepareHumanMersenneTwisterUniformInt(
            Math.max(p1 - range, 0),
            Math.min(maxN, p1 + range),
          )(first.state);
        state = second.state;
        let p2: number = second.value;
        if (Math.abs(p1 - p2) < 2) {
          if (p1 < maxN - 1) p2 = p1 + 2;
          else if (p1 > 1) p2 = p1 - 2;
          else continue;
        }
        if (p1 > p2) [p1, p2] = [p2, p1];
        if (space.checkMotion(states[p1]!, states[p2]!)) {
          states.splice(p1 + 1, p2 - p1 - 1);
          nochange = 0;
          result = true;
        }
      }
      return { states, shortened: result, state };
    };
  }

  /*
   * `PathSimplifier::collapseCloseVertices` at its defaults: the closest pair
   * of non-adjacent vertices joined where their segment is valid, a pair whose
   * segment is not valid set aside.
   */
  function prepareCollapseCloseVertices(
    space: ISpace,
  ): (path: readonly number[][]) => number[][] {
    return (path: readonly number[][]): number[][] => {
      if (path.length < 3) return [...path];
      const maxSteps: number = path.length;
      const maxEmptySteps: number = path.length;

      // Each vertex with its distances to the ones after the next, by their
      // places in the path; a cut takes a vertex and its place from each row.
      let vertices: IVertex[] = path.map(
        (state: number[], i: number): IVertex => ({
          state,
          distances: path.map((other: readonly number[], j: number): number =>
            j < i + 2 ? Infinity : space.distance(state, other),
          ),
        }),
      );
      let nochange: number = 0;
      for (
        let s: number = 0;
        s < maxSteps && nochange < maxEmptySteps;
        ++s, ++nochange
      ) {
        let minDist: number = Infinity;
        let p1: number = -1;
        let p2: number = -1;
        vertices.forEach(({ distances }: IVertex, i: number): void => {
          for (let j: number = i + 2; j < vertices.length; ++j) {
            const d: number = distances[j]!;
            if (d < minDist) {
              minDist = d;
              p1 = i;
              p2 = j;
            }
          }
        });
        if (p1 < 0 || p2 < 0) break;
        const joined: boolean = space.checkMotion(
          vertices[p1]!.state,
          vertices[p2]!.state,
        );
        if (joined) {
          vertices = cut(vertices, p1, p2).map(
            ({ state, distances }: IVertex): IVertex => ({
              state,
              distances: cut(distances, p1, p2),
            }),
          );
          nochange = 0;
        } else
          vertices = vertices.map(
            (vertex: IVertex, i: number): IVertex =>
              i !== p1
                ? vertex
                : {
                    ...vertex,
                    distances: vertex.distances.map(
                      (d: number, j: number): number =>
                        j === p2 ? Infinity : d,
                    ),
                  },
          );
      }
      return vertices.map(({ state }: IVertex): number[] => state);
    };
  }

  /*
   * A vertex of a path and its distances to the others.
   */
  interface IVertex {
    /*
     * The state.
     */
    state: number[];

    /*
     * Its distance to each vertex of the path, by the vertex's place.
     */
    distances: readonly number[];
  }

  /*
   * A list without what lies strictly between two of its places.
   */
  function cut<T>(list: readonly T[], first: number, last: number): T[] {
    return [...list.slice(0, first + 1), ...list.slice(last)];
  }

  /*
   * `PathSimplifier::partialShortcutPath` at its defaults (`maxSteps` and
   * `maxEmptySteps` the state count, `rangeRatio` 0.33, `snapToVertex` 0.005):
   * two random points along the path, the second within the range of the first,
   * each snapped to a vertex nearer than the threshold, joined where their
   * segment is valid and shorter than the path between them.
   */
  function preparePartialShortcutPath(
    space: ISpace,
  ): (
    path: readonly number[][],
    rng: IHumanMersenneTwisterState,
  ) => IShortened {
    return (
      path: readonly number[][],
      rng: IHumanMersenneTwisterState,
    ): IShortened => {
      const states: number[][] = [...path];
      if (states.length < 3) return { states, shortened: false, state: rng };
      const maxSteps: number = states.length;
      const maxEmptySteps: number = states.length;
      const rangeRatio: number = 0.33;
      let state: IHumanMersenneTwisterState = rng;
      const snapToVertex: number = 0.005;

      // The path length up to each state (OMPL's costs and dists alike).
      const dists: number[] = [0];
      for (let i: number = 1; i < states.length; ++i)
        dists.push(dists[i - 1]! + space.distance(states[i - 1]!, states[i]!));
      let threshold: number = dists[dists.length - 1]! * snapToVertex;
      let rd: number = rangeRatio * dists[dists.length - 1]!;
      let result: boolean = false;
      let nochange: number = 0;
      for (
        let i: number = 0;
        i < maxSteps && nochange < maxEmptySteps;
        ++i, ++nochange
      ) {
        const total: number = dists[dists.length - 1]!;
        const snap: ReturnType<typeof prepareSnap> = prepareSnap(
          dists,
          threshold,
        );
        const drawn0: IHumanMersenneTwisterDrawn =
          prepareHumanMersenneTwisterUniformReal(0, total)(state);
        const distTo0: number = drawn0.value;
        const [pos0, index0]: ISnap = snap(distTo0);
        const drawn1: IHumanMersenneTwisterDrawn =
          prepareHumanMersenneTwisterUniformReal(
            Math.max(0, distTo0 - rd),
            Math.min(distTo0 + rd, total),
          )(drawn0.state);
        state = drawn1.state;
        const distTo1: number = drawn1.value;
        const [pos1, index1]: ISnap = snap(distTo1);

        // Points on the same path segment are not worth a try.
        if (
          pos0 === pos1 ||
          index0 === pos1 ||
          index1 === pos0 ||
          pos0 + 1 === index1 ||
          pos1 + 1 === index0 ||
          (index0 >= 0 && index1 >= 0 && Math.abs(index0 - index1) < 2)
        )
          continue;
        function at(pos: number, index: number, d: number): number[] {
          return index >= 0
            ? states[index]!
            : space.interpolate(
                states[pos]!,
                states[pos + 1]!,
              )((d - dists[pos]!) / (dists[pos + 1]! - dists[pos]!));
        }
        let s0: number[] = at(pos0, index0, distTo0);
        let s1: number[] = at(pos1, index1, distTo1);
        if (!space.checkMotion(s0, s1)) continue;
        let [p0, p1, i0, i1]: [number, number, number, number] = [
          pos0,
          pos1,
          index0,
          index1,
        ];
        if (p0 > p1) {
          [p0, p1] = [p1, p0];
          [i0, i1] = [i1, i0];
          [s0, s1] = [s1, s0];
        }

        // The shortcut must be shorter than the path between its ends.
        let alongPath: number =
          i0 >= 0 ? 0 : space.distance(s0, states[p0 + 1]!);
        for (let k: number = p0 + 1; k < p1; ++k)
          alongPath += space.distance(states[k]!, states[k + 1]!);
        alongPath += i1 >= 0 ? 0 : space.distance(states[p1]!, s1);
        if (alongPath < space.distance(s0, s1)) continue;

        if (i0 < 0 && i1 < 0) {
          if (p0 + 1 === p1) {
            states[p1] = s0;
            states.splice(p1 + 1, 0, s1);
          } else {
            states[p0 + 1] = s0;
            states[p1] = s1;
            states.splice(p0 + 2, p1 - p0 - 2);
          }
        } else if (i0 >= 0 && i1 >= 0) states.splice(i0 + 1, i1 - i0 - 1);
        else if (i0 < 0 && i1 >= 0) {
          states[p0 + 1] = s0;
          states.splice(p0 + 2, i1 - p0 - 2);
        } else {
          states[p1] = s1;
          states.splice(i0 + 1, p1 - i0 - 1);
        }

        // The helper lengths from the first changed state on.
        dists.length = states.length;
        for (let j: number = p0 + 1; j < states.length; ++j)
          dists[j] = dists[j - 1]! + space.distance(states[j - 1]!, states[j]!);
        threshold = dists[dists.length - 1]! * snapToVertex;
        rd = rangeRatio * dists[dists.length - 1]!;
        result = true;
        nochange = 0;
      }
      return { states, shortened: result, state };
    };
  }

  /*
   * A point along the path as `preparePartialShortcutPath` places it: the index
   * of the waypoint at or after it (`std::lower_bound`), moved back to the
   * segment's start, and the waypoint it snaps to, or -1.
   */
  function prepareSnap(
    dists: readonly number[],
    threshold: number,
  ): (d: number) => ISnap {
    const atOrAfter: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
        dists.length,
        (index: number): number => dists[index]!,
      );
    return (d: number): ISnap => {
      let pos: number = Math.min(dists.length - 1, atOrAfter(d));
      if (pos === 0 || dists[pos]! - d < threshold) return [pos, pos];
      while (pos > 0 && d < dists[pos]!) --pos;
      return [pos, d - dists[pos]! < threshold ? pos : -1];
    };
  }

  /*
   * A point's segment start and the waypoint it snapped to, or -1.
   */
  type ISnap = [number, number];
}
