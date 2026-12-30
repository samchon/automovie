import type {
  IAutoMovieRigLoose,
  IAutoMovieStagedLoose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMoviePhysicsLooseFollowing } from "../../services/AutoMoviePhysicsLooseFollowing";
import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { IFindingReport } from "../findings/IFindingReport";
import { answerWith } from "../findings/answerWith";
import { createFindingReport } from "../findings/createFindingReport";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseLag } from "./ILooseLag";
import type { ILoosePair } from "./ILoosePair";
import type { ILooseRuleCache } from "./ILooseRuleCache";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { LOOSE_MEMORY_FORMAT } from "./LOOSE_MEMORY_FORMAT";
import { beginLag } from "./beginLag";
import { carryMatter } from "./carryMatter";
import { endBase } from "./endBase";
import { hangPoints } from "./hangPoints";
import { isHeld } from "./isHeld";
import { isQuiet } from "./isQuiet";
import { keepOut } from "./keepOut";
import { lagFrame } from "./lagFrame";
import { lagPiece } from "./lagPiece";
import { listFrames } from "./listFrames";
import { listKnownSeconds } from "./listKnownSeconds";
import { packMemory } from "./packMemory";
import { prepareLag } from "./prepareLag";
import { prepareLoose } from "./prepareLoose";
import { prepareSpan } from "./prepareSpan";
import { readMeshes } from "./readMeshes";
import { sampleState } from "./sampleState";
import { storeStates } from "./storeStates";

/**
 * Let the loose parts of a request follow what holds them, and write their
 * movement as a simulation does.
 *
 * Each chain point integrates a critically damped second-order pendulum /
 * stated-lag filter (Rao, *Mechanical Vibrations*, 6th ed., ch. 2) over each
 * polynomial curve piece by {@link lagPiece}, with steps not shorter than
 * `max(one.time, (end - start) / 4096)`. When a step of that length leaves an
 * error above the caller's distance tolerance, a `"missed"` finding is recorded
 * alongside the integrated motion.
 */
export function followLoose(
  given: AutoMoviePhysicsLooseFollowing.IProps,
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
  const one: ILooseCase = { ...prepared, movers: lag.movers };
  const { interval } = one.props;
  const seconds: readonly number[] = listKnownSeconds(one);
  const spans: ILooseFrame[][] = [];
  const rules: ILooseRuleCache = { ratios: new Map(), unstated: new Map(), stated: new Map() };
  const [[from, to]] = listFrames(interval.start, interval.end);
  const begun = beginLag(one, lag, given.start, to - from);
  let state: ILooseState = begun.state;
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
    if (isStationaryLagSpan(one, span, lag, state, start, end)) {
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
      ({ state } = stillFrame);
    } else if (pairs.length === 0) {
      // Split at underlying curve/law knots first so every closed-form cubic check stays within a single polynomial piece.
      const pieceKnots: readonly number[] = listPieceKnots(one, start, end);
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
      for (let i: number = 0; i + 1 < pieceKnots.length; ++i) {
        frames.push(
          ...lagPiece(one, span, lag, state, pieceKnots[i]!, pieceKnots[i + 1]!, minStep, tell),
        );
        ({ state } = frames.at(-1)!);
      }
    } else {
      for (const [first, last] of listFrames(start, end)) {
        const frame: ILooseFrame = lagFrame(
          one,
          span,
          lag,
          pairs,
          state,
          first,
          last,
        );
        frames.push(frame);
        ({ state } = frame);
      }
    }
    spans.push(frames);
    state = { ...state, bases: endBase(one, state.bases, end) };
  }
  const still = one.carried.map((matter) =>
    carryMatter(one, matter, state.rigids),
  );
  const end = packMemory(one, state, interval.end);
  const stored = storeStates(one, spans, one, null).map((blocks, matter) => blocks.map((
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

/** Let a part that nothing holds stand in the shape in which its rig lays it. No strain counts in it. */
function standAsLaid(part: IAutoMovieRigLoose): IAutoMovieRigLoose {
  return part.type !== "joints" && part.begin?.length === part.rest.length && !isHeld(part)
    ? { ...part, rest: part.begin }
    : part;
}

/** Whether target hang places and current loose state are certified stationary across `[start, end]`. */
function isStationaryLagSpan(
  one: ILooseCase,
  span: ILooseSpan,
  lag: ILooseLag,
  state: ILooseState,
  start: number,
  end: number,
): boolean {
  if (span.shape !== null || end <= start) return false;
  // Require certified quietness across the entire interval so oscillating curves are never skipped.
  if (!isQuiet(one, start, end)) return false;
  // Stationary speed/place threshold: 1e-3 of the caller's distance tolerance,
  // with a 1e-9 binary64 rounding floor when tolerance is zero.
  const tol: number = Math.max(1e-9, one.distance * 1e-3);
  for (let k: number = 0; k < state.speeds.length; ++k)
    if (Math.abs(state.speeds[k]!) > tol) return false;
  const atStart = hangPoints(one, lag, span.base(start), start, "right");
  const p0: Float64Array = atStart.places;
  for (let k: number = 0; k < p0.length; ++k)
    if (Math.abs(state.places[k]! - p0[k]!) > tol) return false;
  return true;
}

/** Collect all interior curve and law knots inside `(start, end)` so each sub-interval is a single polynomial piece. */
function listPieceKnots(
  one: ILooseCase,
  start: number,
  end: number,
): readonly number[] {
  const raw: number[] = [];
  const addCurve = (times: Float64Array | undefined): void => {
    if (!times) return;
    for (let i: number = 0; i < times.length; ++i) {
      const t: number = times[i]!;
      if (t > start && t < end) raw.push(t);
    }
  };
  for (const { move } of one.movers) {
    addCurve(move.place.times);
    addCurve(move.attitude.times);
  }
  for (const { move } of one.shifts) {
    addCurve(move.place.times);
    addCurve(move.attitude.times);
  }
  for (const { law } of one.laws) addCurve(law.size?.times);
  if (raw.length === 0) return [start, end];
  raw.sort((a, b) => a - b);
  const out: number[] = [start];
  // Knot deduplication margin: 1e-3 of the caller's time tolerance, with a
  // 1e-12 binary64 rounding floor.
  const eps: number = Math.max(1e-12, one.time * 1e-3);
  for (const t of raw) {
    if (t > out[out.length - 1]! + eps && t < end - eps) out.push(t);
  }
  out.push(end);
  return out;
}
