import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPartedPieces,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { upperHypot3 } from "../clearance/upperHypot3";
import { STATE } from "../free-flight/STATE";
import { writeRootInto } from "../free-flight/writeRootInto";
import { listJumps } from "../influence/listJumps";
import type { IJointSwing } from "./IJointSwing";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseSample } from "./ILooseSample";
import type { ILooseWorkspace } from "./ILooseWorkspace";
import { SAME } from "./SAME";
import { fitRows } from "./fitRows";
import { layRow } from "./layRow";
import { sampleState } from "./sampleState";
import { withLooseWorkspace } from "./withLooseWorkspace";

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
  { props: { bodies, interval }, rigids, shifts, joints, groups, distance, angle, work }: ILooseCase,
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
      one.turns.every((value, k) => value === other.turns[k]) &&
      one.swings.every((
      value,
      k,
    ) => value === other.swings[k]);
  }
  // Keep both rows where a law changes. Equal position and velocity at
  // release do not let a cubic borrow acceleration from the next span.
  let next: number = 0;
  const batches: readonly (readonly ILooseSample[])[] = frames.map(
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
  const samples: readonly ILooseSample[] = batches.flat();
  const extra = frames.some(({ rigidCuts }) => rigidCuts)
    ? frames.flatMap(({ rigidCuts }) => rigidCuts ?? [])
    : [];
  const seconds: readonly number[] = samples.map(({ second }) => second);
  const solved: Set<number> = new Set();
  for (const { swings } of frames) if (swings)
    for (const child of swings.keys()) solved.add(child);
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
    work?.debit("operations", pieces.length);
    work?.debit("traversed", 2 * 4 * width * pieces.length * Float64Array.BYTES_PER_ELEMENT);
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
    return withLooseWorkspace(work, (workspace) => fitRoot(rigid, from, workspace));
  }

  function fitRoot(
    rigid: number,
    from: number,
    workspace: ILooseWorkspace | undefined,
  ): Pick<IAutoMovieResolvedPartedPieces, "place" | "attitude"> {
    workspace?.doubles(15 + 9 + STATE);
    const shape = new Float64Array(15);
    const turn = new Float64Array(9);
    const buffer = new Float64Array(STATE);
    const rows: Float64Array[] = [];
    const timesOf: number[] = [];
    let cut: number = 0;
    while (cut < extra.length && extra[cut]!.second < seconds[from]!) ++cut;
    for (let i: number = from; i < samples.length; ++i) {
      while (cut < extra.length && extra[cut]!.second < samples[i]!.second) append(extra[cut++]!);
      append(samples[i]!);
    }
    function append({ second, side, rigids: states }: Pick<ILooseSample, "second" | "side" | "rigids">): void {
      timesOf.push(second);
      work?.debit("operations");
      workspace?.doubles(14);
      const root: Float64Array = writeRootInto(
        rigids[rigid].shape,
        side === "left" && parts(second)
          ? AutoMovieGeometryMath.adjacentFloat64(second, false)
          : second,
        states.subarray(STATE * rigid, STATE * (rigid + 1)),
        1, shape, turn, buffer,
      );
      const before: Float64Array | undefined = rows[rows.length - 1];
      // Both signs of a quaternion are one attitude. The curve stays on one side.
      const sign: 1 | -1 = before && before[3] * root[3] + before[4] * root[4] + before[5] * root[5] + before[6] * root[6] < 0
        ? -1
        : 1;
      rows.push(layRow(root, sign));
    }
    if (rows.length === 1) {
      // What comes off at the very end still has its place and its speed there.
      work?.debit("operations");
      workspace?.doubles(14);
      const [row] = rows;
      timesOf.push(timesOf[0] + 1);
      rows.push(row.map((value, k) => (k < 7 ? value + row[k + 7] : value)));
    }
    const { times, pieces } = fitRows(timesOf, rows, (_found, _row, error, floor) => {
      if (upperHypot3(error[0], error[1], error[2]) > SHARE * distance) return false;
      const miss: number = upperHypot3(upperHypot3(error[3], error[4], error[5]), error[6], 0);
      // Both norms exceed floor - miss. The normalized chord is at most
      // miss divided by that minimum, and the rotation at most pi times it.
      return floor > miss && Math.PI * miss <= (floor - miss) * SHARE * angle;
    }, impacts.get(rigids[rigid].body), workspace);
    return {
      place: gather("place", 3, times, pieces, 0),
      attitude: gather("attitude", 4, times, pieces, 3),
    };
  }

  const degrees: number = AutoMovieGeometryMath.degrees(1);
  return bodies.map(({ body, rig, pieces: given }, index) => {
    const root = groups.find(
      (group) => group.index === index && group.joints === 0,
    );
    const coordinates: (IAutoMovieStagedCurve | null)[] = rig.coordinates.map(
      () => null,
    );
    for (const { child, first, freedoms, lever } of joints) {
      if (rigids[child].index !== index) continue;
      for (const [k, { coordinate, turns }] of freedoms.entries()) withLooseWorkspace(work, (workspace) => {
        const unit: number = turns ? degrees : 1;
        function row(place: number, speed: number): Float64Array {
          work?.debit("operations");
          workspace?.doubles(2);
          return Float64Array.of(unit * place, unit * speed);
        }
        const rowOf = (sample: ILooseSample): Float64Array =>
          row(sample.turns[first + k], sample.swings[first + k]);
        const cuts: Set<number> | undefined = solved.has(child) ? new Set(impacts.get(body)) : undefined;
        const knots: number[] = [];
        const rows: Float64Array[] = [];
        if (cuts) {
          for (const [frame, { swings }] of frames.entries()) {
            const swing: IJointSwing | undefined = swings?.get(child);
            if (!swing) {
              for (const sample of batches[frame]) {
                knots.push(sample.second);
                rows.push(rowOf(sample));
              }
              continue;
            }
            // Use the analytic end rates even when an unrelated contact or a
            // mesh step puts extra samples inside this monotone interval.
            const arc = swing.arcs[0];
            knots.push(arc.start);
            rows.push(row(arc.place, arc.speed));
            cuts.add(arc.start);
            for (const { end, final, rate } of swing.arcs) {
              knots.push(end);
              rows.push(row(final, rate));
              cuts.add(end);
            }
          }
        }
        const most: number = SHARE * (turns ? degrees * Math.min(angle, distance / lever) : distance);
        const { times, pieces } = fitRows(
          cuts ? knots : seconds,
          cuts ? rows : samples.map(rowOf),
          (_found, _row, error) => error[0] <= most,
          cuts ?? impacts.get(body),
          workspace,
        );
        coordinates[coordinate] = gather("scalar", 1, times, pieces, 0);
      });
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
