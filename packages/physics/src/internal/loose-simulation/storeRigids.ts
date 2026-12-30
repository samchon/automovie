import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPartedPieces,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { STATE } from "../free-flight/STATE";
import { writeRoot } from "../free-flight/writeRoot";
import { listJumps } from "../influence/listJumps";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseSample } from "./ILooseSample";
import { SAME } from "./SAME";
import { fitRows } from "./fitRows";
import { sampleState } from "./sampleState";
import { squared } from "./squared";

/** Share of the tolerance by which the stored cubics may miss the states between them. */
const SHARE: number = 1 / 10;

/**
 * Store free roots and the coordinates of loose joints as cubics.
 *
 * What a body has beside them is told by nothing here. So its place is `null` when something
 * leads it, and so is each coordinate that is not loose. A link that came off is told in the world from then on.
 *
 * @returns The curves of each body in the order of the request.
 */
export function storeRigids(
  { props: { bodies, interval }, rigids, shifts, joints, groups, distance, angle }: ILooseCase,
  frames: readonly ILooseFrame[],
  events: readonly AutoMoviePhysicsLooseSimulation.IEvent[] = [],
): readonly IAutoMovieResolvedPieces[] {
  const impacts = new Map<number, Set<number>>();
  const instants: number[] = [];
  function anchor(body: number, second: number): void {
    let own = impacts.get(body);
    if (!own) impacts.set(body, own = new Set());
    own.add(second);
  }
  if (rigids.length > 0) for (const { kind, a, b, second } of events) {
    if (kind !== "impact") continue;
    if (instants.at(-1) !== second) instants.push(second);
    anchor(a.body, second);
    if (b && b.body !== a.body) anchor(b.body, second);
  }
  const jumps: readonly number[] = shifts.flatMap(({ move }) =>
    listJumps(move, interval.start - SAME, interval.end + SAME),
  );
  /** Whether something inside a body jumps there, so that its root has two speeds. */
  function parts(second: number): boolean {
    return jumps.some((jump) => Math.abs(jump - second) <= SAME);
  }
  function repeats(one: ILooseSample, other: ILooseSample): boolean {
    return one.rigids.every((value, k) => value === other.rigids[k]) &&
      one.swings.every((
      value,
      k,
    ) => value === other.swings[k]);
  }
  // Keep both rows where a law changes. Equal position and velocity at
  // release do not let a cubic borrow acceleration from the next span.
  let next: number = 0;
  const samples: readonly ILooseSample[] = frames.flatMap(
    ({ states, steps, cases, end, span }, frame) => {
      const before: readonly ILooseSample[] = frame === 0
        ? []
        : frames[frame - 1].states;
      const start: number = before.length > 0 && states[0].second !== span.start && !parts(states[0].second) &&
        repeats(before[before.length - 1], states[0]) ? 1 : 0;
      // A frame with a mesh can omit intermediate steps from its display rows.
      // Recover only the missing impact rows from its retained rigid states.
      let at: number = start;
      let step: number = 0;
      let added: ILooseSample[] | undefined;
      let copied: number = start;
      while (next < instants.length && instants[next]! <= end) {
        const second: number = instants[next++]!;
        while (at < states.length && states[at]!.second < second) ++at;
        if (states[at]?.second === second) continue;
        while (step < steps.length && steps[step]!.second < second) ++step;
        if (steps[step]?.second !== second) continue;
        added ??= [];
        for (; copied < at; ++copied) added.push(states[copied]!);
        added.push(sampleState(cases[step]!, steps[step]!.state, second, "left"));
      }
      if (!added) return start === 0 ? states : states.slice(start);
      for (; copied < states.length; ++copied) added.push(states[copied]!);
      return added;
    },
  );
  const seconds: readonly number[] = samples.map(({ second }) => second);
  /** Number of the last state of a second, or of the first one of all. */
  function lastOf(second: number): number {
    let lo: number = 0;
    let hi: number = seconds.length;
    while (lo < hi) {
      const mid: number = (lo + hi) >>> 1;
      if (seconds[mid]! > second) hi = mid;
      else lo = mid + 1;
    }
    return Math.max(0, lo - 1);
  }
  function gather(
    kind: IAutoMovieStagedCurve["kind"],
    width: 1 | 3 | 4,
    times: Float64Array,
    pieces: readonly Float64Array[],
    from: number,
  ): IAutoMovieStagedCurve {
    const coefficients: Float64Array = new Float64Array(
      4 * width * pieces.length,
    );
    for (const [piece, own] of pieces.entries())
      coefficients.set(own.subarray(4 * from, 4 * (from + width)), 4 * width * piece);
    return { kind, width, times, coefficients };
  }

  /** @param from Number of the first state that counts. */
  function storeRoot(
    rigid: number,
    from: number = 0,
  ): Pick<IAutoMovieResolvedPartedPieces, "place" | "attitude"> {
    const rows: Float64Array[] = [];
    const timesOf: number[] = seconds.slice(from);
    for (const { second, side, rigids: states } of samples.slice(from)) {
      const root: Float64Array = writeRoot(
        rigids[rigid].shape,
        side === "left" && parts(second)
          ? Math3.adjacentFloat64(second, false)
          : second,
        states.subarray(STATE * rigid, STATE * (rigid + 1)),
        1,
      );
      const before: Float64Array | undefined = rows[rows.length - 1];
      // Both signs of a quaternion are one attitude. The curve stays on one side.
      const sign: number = before && before[3] * root[3] + before[4] * root[4] + before[5] * root[5] + before[6] * root[6] < 0
        ? -1
        : 1;
      const [x, y, z, w]: readonly number[] = [3, 4, 5, 6].map(
        (k) => sign * root[k],
      );
      const [a, b, c]: readonly number[] = [10, 11, 12].map((k) => root[k]);
      rows.push(
        Float64Array.of(
          root[0],
          root[1],
          root[2],
          x,
          y,
          z,
          w,
          root[7],
          root[8],
          root[9],
          (a * w + b * z - c * y) / 2,
          (b * w + c * x - a * z) / 2,
          (c * w + a * y - b * x) / 2,
          -(a * x + b * y + c * z) / 2,
        ),
      );
    }
    if (rows.length === 1) {
      // What comes off at the very end still has its place and its speed there.
      const [row] = rows;
      timesOf.push(timesOf[0] + 1);
      rows.push(row.map((value, k) => (k < 7 ? value + row[k + 7] : value)));
    }
    const { times, pieces } = fitRows(timesOf, rows, (found, row) => {
      if (
        Math.sqrt(squared(found[0] - row[0]) + squared(found[1] - row[1]) + squared(found[2] - row[2])) > SHARE * distance
      )
        return false;
      const size: number = Math.sqrt(found[3] * found[3] + found[4] * found[4] + found[5] * found[5] + found[6] * found[6]);
      let square: number = 0;
      for (let k: number = 3; k < 7; ++k)
        square += squared(found[k] / size - row[k]);
      // The distance of two unit quaternions is half of the small angle between them.
      return 2 * Math.sqrt(square) <= SHARE * angle;
    }, impacts.get(rigids[rigid].body));
    return {
      place: gather("place", 3, times, pieces, 0),
      attitude: gather("attitude", 4, times, pieces, 3),
    };
  }

  const degrees: number = Math3.degrees(1);
  return bodies.map(({ body, rig, pieces: given }, index) => {
    const root = groups.find(
      (group) => group.index === index && group.joints === 0,
    );
    const coordinates: (IAutoMovieStagedCurve | null)[] = rig.coordinates.map(
      () => null,
    );
    for (const { child, first, freedoms, lever } of joints) {
      if (rigids[child].index !== index) continue;
      for (const [k, { coordinate, turns }] of freedoms.entries()) {
        const unit: number = turns ? degrees : 1;
        const rows: readonly Float64Array[] = samples.map((sample) =>
          Float64Array.of(
            unit * sample.turns[first + k],
            unit * sample.swings[first + k],
          ),
        );
        const most: number = SHARE * (turns ? degrees * Math.min(angle, distance / lever) : distance);
        const { times, pieces } = fitRows(
          seconds,
          rows,
          (found, row) => Math.abs(found[0] - row[0]) <= most,
          impacts.get(body),
        );
        coordinates[coordinate] = gather("scalar", 1, times, pieces, 0);
      }
    }
    const parted: readonly IAutoMovieResolvedPartedPieces[] = joints.flatMap((
      { child, off },
    ) =>
      (off && rigids[child].index === index && samples.length > 0
        ? [{ link: rigids[child].link, ...storeRoot(child, lastOf(off.second)) }]
        : []));
    return {
      ...(parted.length > 0 ? { parted } : {}),
      body,
      interval,
      holder: -1,
      ...(root ? storeRoot(root.first) : { place: null, attitude: null }),
      coordinates,
      still: given
        ? given.still.slice()
        : Float64Array.from(rig.coordinates, ({ rest }) => rest),
    };
  });
}
