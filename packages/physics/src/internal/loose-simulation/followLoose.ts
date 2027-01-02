import type {
  IAutoMovieRigLoose,
  IAutoMovieStagedLoose,
  IAutoMovieStagingResult,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { AutoMoviePhysicsLooseFollowing } from "../../services/AutoMoviePhysicsLooseFollowing";
import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { IFindingReport } from "../findings/IFindingReport";
import { answerWith } from "../findings/answerWith";
import { createFindingReport } from "../findings/createFindingReport";
import { FRAME } from "../influence/FRAME";
import type { ILagSum } from "./ILagSum";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseHung } from "./ILooseHung";
import type { ILooseLag } from "./ILooseLag";
import type { ILoosePair } from "./ILoosePair";
import type { ILoosePointSide } from "./ILoosePointSide";
import type { ILooseRuleCache } from "./ILooseRuleCache";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { LOOSE_MEMORY_FORMAT } from "./LOOSE_MEMORY_FORMAT";
import { beginLag } from "./beginLag";
import { carryLagStill } from "./carryLagStill";
import { carryMatter } from "./carryMatter";
import { courseOfLag } from "./courseOfLag";
import { endBase } from "./endBase";
import { hangPoints } from "./hangPoints";
import { isHeld } from "./isHeld";
import { isQuiet } from "./isQuiet";
import { keepOut } from "./keepOut";
import { lagBeside } from "./lagBeside";
import { lagPiece } from "./lagPiece";
import { listFrames } from "./listFrames";
import { listKnownSeconds } from "./listKnownSeconds";
import { listPieceKnots } from "./listPieceKnots";
import { packMemory } from "./packMemory";
import { prepareLag } from "./prepareLag";
import { prepareLagBound } from "./prepareLagBound";
import { prepareLagMover } from "./prepareLagMover";
import { prepareLoose } from "./prepareLoose";
import { prepareRootReads } from "./prepareRootReads";
import { prepareSpan } from "./prepareSpan";
import { readMeshes } from "./readMeshes";
import { sampleState } from "./sampleState";
import { storeStates } from "./storeStates";
import { tellLagSum } from "./tellLagSum";
import { tellOpenLag } from "./tellOpenLag";

/**
 * Let the loose parts of a request follow what holds them, and write their
 * movement as a simulation does.
 *
 * Each chain point integrates a critically damped second-order pendulum /
 * stated-lag filter (Rao, *Mechanical Vibrations*, 6th ed., ch. 2) over each
 * polynomial curve piece by {@link lagPiece}, with steps not shorter than
 * `max(one.time, (end - start) / 4096)`. When a step of that length leaves an
 * error above the caller's distance tolerance, a `"missed"` finding is recorded
 * alongside the integrated motion. When a step is not proved to stay within it, or
 * the errors of all steps together are not, an `"undecided"` warning is.
 */
export function followLoose(
  given: AutoMoviePhysicsLooseFollowing.IProps,
  work?: IAutoMovieWorkObserver,
): IAutoMovieStagingResult<AutoMoviePhysicsLooseSimulation.ISimulated, AutoMoviePhysicsLooseSimulation.ISimulated> {
  const report: IFindingReport = createFindingReport(
    "AutoMoviePhysicsLooseFollowing.follow",
  );
  const bodies: readonly AutoMoviePhysicsLooseSimulation.IBody[] = given.bodies.map(
    (own) => {
      const { body, rig, loose } = own;
      const joints: number[] = [];
      const points: number[] = [];
      for (const part of loose)
        (rig.rig.loose?.[part]?.type === "joints" ? joints : points).push(part);
      if (joints.length > 0)
        report.tell("unsupported", [body, ...joints], "loose parts that are made of points", `Loose parts ${joints.join(", ")} of body ${body} are made of joints, which follow nothing. They are left out.`, "Let them be simulated.");
      return {
        ...own,
        loose: points,
        shape: [],
        rig: { ...rig, rig: { ...rig.rig, loose: rig.rig.loose?.map(standAsLaid) } },
      };
    },
  );
  const prepared: ILooseCase = prepareLoose(
    report,
    { ...given, bodies, holds: [], most: Infinity },
    readMeshes(given.start),
  );
  const lag: ILooseLag = prepareLag(prepared);
  const carriers = new Set(lag.links.map(({ mover }) => mover));
  const width: number = FRAME + 14;
  const release = carriers.size ? work?.reserve(carriers.size * width * Float64Array.BYTES_PER_ELEMENT) : undefined;
  try {
    const movers = [...lag.movers];
    const scratch = new Float64Array(carriers.size * width);
    let at: number = 0;
    for (const i of carriers) {
      movers[i] = prepareLagMover(movers[i]!, scratch.subarray(at, at + width));
      at += width;
    }
    return follow({ ...prepared, movers, ...(work ? { work } : {}) }, { ...lag, movers });
  } finally {
    release?.();
  }
}

/** Integrate before fitting, keeping the carrier readers for both. */
function follow(one: ILooseCase, lag: ILooseLag): ReturnType<typeof followLoose> {
  const { work } = one;
  const size: number = 7 * one.masses.length;
  let release = size > 0 ? work?.reserve(size * Float64Array.BYTES_PER_ELEMENT) : undefined;
  function retire(): void {
    const finish = release;
    release = undefined;
    finish?.();
  }
  try {
    const scratch = new Float64Array(size);
    const { spans, state } = integrate(one, lag, scratch);
    return store(one, spans, state, scratch, retire);
  } finally {
    retire();
  }
}

/** Carry seven disjoint error rows through accepted steps only. */
function integrate(
  one: ILooseCase,
  lag: ILooseLag,
  scratch: Float64Array,
): { spans: ILooseFrame[][]; state: ILooseState } {
  const { report, props: { interval, start: initial } } = one;
  const seconds: readonly number[] = listKnownSeconds(one);
  const spans: ILooseFrame[][] = [];
  const rules: ILooseRuleCache = { ratios: new Map(), unstated: new Map(), stated: new Map() };
  const [[from, to]] = listFrames(interval.start, interval.end);
  const begun = beginLag(one, lag, initial, to - from);
  let state: ILooseState = begun.state;
  const boundOf: ReturnType<typeof prepareLagBound> = prepareLagBound(one, lag);
  const row = (index: number): Float64Array =>
    scratch.subarray(index * one.masses.length, (index + 1) * one.masses.length);
  const sum: ILagSum = { across: row(0), quick: row(1), rates: row(2), places: row(3), speeds: row(4), gains: row(5), shifts: row(6) };
  const summed: ISummed = { metres: 0, second: interval.start, isPushed: false, isTold: false };
  const tellOpen = (from: number, to: number, metres: number): void => {
    if (tellOpenLag(report, from, to, metres, one.distance) && metres === Infinity) summed.isTold = true;
  };
  const addError = (begin: number, stop: number, metres: number): void => {
    if (metres > summed.metres) Object.assign(summed, { metres, second: metres === Infinity ? begin : stop });
  };
  const carry: Parameters<typeof lagPiece>[10] = (miss, from, course, begin, stop) => {
    // Behind a step that nothing bounds nothing is known of the sum.
    if (summed.metres === Infinity) return;
    if (miss === null) summed.isPushed = true;
    addError(begin, stop, miss === null ? Infinity : miss.carry(from, course, stop - begin, sum));
  };
  /** Seconds at which a rest shape begins or ends to change. */
  const shapes: readonly number[] = one.props.changes.flatMap((change) =>
    change.type === "shape" ? [change.during.start, change.during.end] : [],
  ).sort((a, b) => a - b);
  for (const [number, end] of seconds.slice(1).entries()) {
    const start: number = seconds[number];
    const span: ILooseSpan = prepareSpan(one, start, end, state, rules, true);
    const pairs: ILoosePair[] = [];
    for (const pair of span.pairs)
      if (pair.points.length === 1 && pair.rule.kind !== "passes") pairs.push(pair);
    if (span.meshes)
      for (const pair of span.meshes.pairs)
        if (pair.points.length === 1 && pair.rule.kind !== "passes") pairs.push(pair);
    // What overlaps before anything has moved was laid so.
    if (number === 0 && !begun.goesOn)
      state =
        { ...state, marks: keepOut(one, pairs, state.places.slice(), start, null).marks };
    else if (number === 0 && begun.freshMatters.size > 0) {
      const freshPairs: readonly ILoosePair[] = pairs.filter(({ cord }) =>
        begun.freshMatters.has(cord),
      );
      // A part that was just laid keeps nothing yet.
      if (freshPairs.length > 0)
        state =
          { ...state, marks: new Map([...state.marks, ...keepOut(one, freshPairs, state.places.slice(), start, null).marks]) };
    }
    const frames: ILooseFrame[] = [];
    /** Where all points hang at the begin, where it is read already. */
    let hung: ILooseHung | null = hangAtRest(one, span, lag, state, start, end);
    if (hung !== null && isSettled(one, hung, state)) {
      const stillFrame: ILooseFrame = {
        start,
        end,
        count: 1,
        states: [
          sampleState(one, state, start, "right"),
          sampleState(one, state, end, "left"),
        ],
        steps: [],
        cases: [],
        cuts: [],
        growth: null,
        one,
        state: { ...state, since: end },
        span,
        depth: 0,
        fault: null,
      };
      frames.push(stillFrame);
      if (summed.metres < Infinity) addError(start, end, carryLagStill(one, lag, sum, hung.rates, span.base(start), end - start, restOf(one)));
      ({ state } = stillFrame);
    } else {
      const minStep: number = Math.max(one.time, (end - start) / 4096);
      const tell = (a: number, b: number, remaining: number): void => {
        report.tell(
          "missed",
          [a, b, remaining],
          `a step error within ${one.distance} metres`,
          `Between seconds ${a} and ${b} the lag integration reached the minimum step ${minStep} s with ${remaining} metres remaining error.`,
          "Relax the distance tolerance or smooth the driving motion.",
        );
      };
      // A duration tolerance cannot merge a change of law. Split once,
      // including rest-shape changes, before making any cubic comparison.
      const ends: readonly number[] = [start, ...listPieceKnots(one, start, end, shapes), end];
      const bound: Parameters<typeof lagPiece>[8] = (begin, stop, thirds) =>
        boundOf(begin, stop, thirds, span.base(begin), span.base(stop), pairs.length > 0);
      if (pairs.length === 0) {
        for (let i: number = 0; i + 1 < ends.length; ++i) {
          frames.push(
            ...lagPiece(one, span, lag, state, ends[i]!, ends[i + 1]!, minStep, tell, bound, tellOpen, carry, hung).frames,
          );
          ({ state } = frames.at(-1)!);
          hung = null;
        }
      } else {
        let sides: ReadonlyMap<number, ILoosePointSide> = new Map();
        const prove: Parameters<typeof lagBeside>[10] = (from, begin, stop, thirds) => {
          const { held, part } = bound(begin, stop, thirds);
          const metres: number = Math.max(held, part(from, courseOfLag(stop - begin, thirds), stop - begin));
          if (metres > one.distance) tellOpen(begin, stop, metres);
        };
        for (let i: number = 0; i + 1 < ends.length; ++i) {
          if (i > 0) {
            // The preceding incoming position and contact side cannot
            // stand in for the outgoing values at a jump.
            hung = null;
            sides = new Map();
          }
          for (const [first, last] of listFrames(ends[i]!, ends[i + 1]!)) {
            const piece = lagPiece(one, span, lag, state, first, last, minStep, tell, bound, tellOpen, carry, hung, (from, begin, stop, thirds, swung) => {
              const beside = lagBeside(one, span, lag, pairs, from, begin, stop, thirds, sides, swung, prove);
              ({ sides } = beside);
              return beside.frames;
            });
            frames.push(...piece.frames);
            ({ state } = piece.frames.at(-1)!);
            // Neighboring frames within this piece share their boundary.
            ({ hung } = piece);
          }
        }
      }
    }
    spans.push(frames);
    state = { ...state, bases: endBase(one, state.bases, end) };
  }
  if (summed.metres > one.distance && !summed.isTold)
    tellLagSum(report, interval.start, summed.second, summed.metres, one.distance, summed.isPushed);
  return { spans, state };
}

/** The seven error rows are dead after integration and can stage a standing knot. */
function store(
  one: ILooseCase,
  spans: readonly (readonly ILooseFrame[])[],
  state: ILooseState,
  scratch: Float64Array,
  retire: () => void,
): ReturnType<typeof followLoose> {
  const { report, props: { bodies, interval } } = one;
  const rootOf = prepareRootReads(one, state.rigids, interval.end, "left");
  const still = one.carried.map((matter) => carryMatter(one, matter, rootOf));
  const end = packMemory(one, state, interval.end);
  const stored = storeStates(one, spans, one, null, { scratch, retire }).map((blocks, matter) => blocks.map((
    block,
    number,
  ) => (number < blocks.length - 1
    ? block
    : {
        ...block,
        memory: { format: LOOSE_MEMORY_FORMAT, data: end[matter].memory },
        ...(end[matter].rest ? { rest: end[matter].rest } : {}),
      })));
  const loose: IAutoMovieStagedLoose[][] = bodies.map(() => []);
  for (const [matter, blocks] of stored.entries())
    for (const block of blocks) loose[one.matters[matter]!.index]!.push(block);
  for (const [matter, { block }] of still.entries()) loose[one.carried[matter]!.index]!.push(block);
  let depth = -Infinity;
  let step = Infinity;
  for (const span of spans)
    for (const frame of span) {
      depth = Math.max(depth, frame.depth);
      step = Math.min(step, frame.end - frame.start);
    }
  return answerWith<AutoMoviePhysicsLooseSimulation.ISimulated>(
    {
      loose,
      pieces: [],
      loads: [],
      pushed: [],
      events: [],
      end: [...end, ...still.map((own) => own.end)],
      depth,
      step,
      assumed: [],
      undamped: [],
    },
    report.findings,
  );
}

/** What the errors of all steps add up to at most. */
interface ISummed {
  metres: number;

  /** The second by which they do, or from which on nothing bounds them. */
  second: number;

  /** Whether a solid is why nothing does. */
  isPushed: boolean;

  /** Whether it is told already that nothing bounds some step. */
  isTold: boolean;
}

/** Let a part that nothing holds stand in the shape in which its rig lays it. No strain counts in it. */
function standAsLaid(part: IAutoMovieRigLoose): IAutoMovieRigLoose {
  return part.type !== "joints" && part.begin?.length === part.rest.length && !isHeld(part)
    ? { ...part, rest: part.begin }
    : part;
}

/** Read where all points hang at the begin of a span in which nothing that leads moves and no point does. `null` for any other one. */
function hangAtRest(
  one: ILooseCase,
  span: ILooseSpan,
  lag: ILooseLag,
  state: ILooseState,
  start: number,
  end: number,
): ILooseHung | null {
  if (span.shape !== null || end <= start) return null;
  // Require certified quietness across the entire interval so oscillating curves are never skipped.
  if (!isQuiet(one, start, end)) return null;
  const tol: number = restOf(one);
  for (let k: number = 0; k < state.speeds.length; ++k)
    if (Math.abs(state.speeds[k]!) > tol) return null;
  return hangPoints(one, lag, span.base(start), start, "right");
}

/** Whether every point is where it hangs. */
function isSettled(
  one: ILooseCase,
  { places }: ILooseHung,
  state: ILooseState,
): boolean {
  const tol: number = restOf(one);
  return places.every((place, k) => Math.abs(state.places[k]! - place) <= tol);
}

/**
 * Metres, and metres per second, that count as rest: 1e-3 of the caller's distance tolerance, with a
 * 1e-9 binary64 rounding floor when tolerance is zero.
 */
function restOf({ distance }: ILooseCase): number {
  return Math.max(1e-9, distance * 1e-3);
}

