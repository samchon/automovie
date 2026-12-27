import type {
  IAutoMovieRigLoose,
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
 * polynomial curve piece using adaptive step-doubling Richardson error
 * estimation (Hairer, Nørsett and Wanner, *Solving Ordinary Differential
 * Equations I*, ch. II.4), bounded below by `max(one.time, (end - start) / 4096)`
 * (12 bisection levels, scaling linearly with interval duration). When the step
 * floor is reached with remaining error above the caller's distance tolerance,
 * a `"missed"` finding is recorded alongside the integrated motion.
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
      const joints: readonly number[] = loose.filter((part) => rig.rig.loose?.[part]?.type === "joints");
      if (joints.length > 0)
        report.tell("unsupported", [body, ...joints], "loose parts that are made of points", `Loose parts ${joints.join(", ")} of body ${body} are made of joints, which follow nothing. They are left out.`, "Let them be simulated.");
      return {
        ...own,
        loose: loose.filter((part) => !joints.includes(part)),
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
  const [[from, to]] = listFrames(interval.start, interval.end);
  const begun = beginLag(one, lag, given.start, to - from);
  let state: ILooseState = begun.state;
  for (const [number, end] of seconds.slice(1).entries()) {
    const start: number = seconds[number];
    const span: ILooseSpan = prepareSpan(one, start, end, state);
    const pairs: readonly ILoosePair[] = [...span.pairs, ...(span.meshes?.pairs ?? [])].filter(
      ({ points, rule }) => points.length === 1 && rule.kind !== "passes",
    );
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
      const tol: number = one.distance;
      // A refused step hands its halves down, since each is the whole step of the next look at it.
      const stepSpan = (
        a: number,
        b: number,
        fromState: ILooseState,
        single: ILooseFrame = lagFrame(one, span, lag, pairs, fromState, a, b),
      ): ILooseState => {
        const dt: number = b - a;
        const mid: number = a + dt * 0.5;
        const firstHalf: ILooseFrame = lagFrame(
          one,
          span,
          lag,
          pairs,
          fromState,
          a,
          mid,
        );
        const secondHalf: ILooseFrame = lagFrame(
          one,
          span,
          lag,
          pairs,
          firstHalf.state,
          mid,
          b,
        );
        let maxDiff: number = 0;
        const sPlaces: Float64Array = single.state.places;
        const hPlaces: Float64Array = secondHalf.state.places;
        for (let k: number = 0; k < sPlaces.length; ++k) {
          const diff: number = Math.abs(sPlaces[k]! - hPlaces[k]!);
          if (diff > maxDiff) maxDiff = diff;
        }
        let midDiff: number = 0;
        if (maxDiff <= tol * 0.5 || dt <= minStep * 1.01) {
          // Verify midpoint cubic interpolation stays within tolerance before accepting one span.
          const mPlaces: Float64Array = firstHalf.state.places;
          for (let k: number = 0; k < mPlaces.length; ++k) {
            const p0: number = fromState.places[k]!;
            const v0: number = fromState.speeds[k]!;
            const p1: number = sPlaces[k]!;
            const v1: number = single.state.speeds[k]!;
            const interp: number = 0.5 * (p0 + p1) + 0.125 * dt * (v0 - v1);
            const diff: number = Math.abs(interp - mPlaces[k]!);
            if (diff > midDiff) midDiff = diff;
          }
          if (maxDiff <= tol * 0.5 && midDiff <= tol) {
            frames.push(single);
            return single.state;
          }
        }
        if (dt <= minStep * 1.01) {
          const remaining: number = Math.max(maxDiff, midDiff);
          if (remaining > tol)
            report.tell(
              "missed",
              [a, b, remaining],
              `a step error within ${tol} metres`,
              `Between seconds ${a} and ${b} the lag integration reached the minimum step ${minStep} s with ${remaining} metres remaining error.`,
              "Relax the distance tolerance or smooth the driving motion.",
            );
          frames.push(firstHalf, secondHalf);
          return secondHalf.state;
        }
        const afterFirst: ILooseState = stepSpan(a, mid, fromState, firstHalf);
        return stepSpan(
          mid,
          b,
          afterFirst,
          afterFirst === firstHalf.state ? secondHalf : undefined,
        );
      };
      for (let i: number = 0; i + 1 < pieceKnots.length; ++i)
        state = stepSpan(pieceKnots[i]!, pieceKnots[i + 1]!, state);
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
  return answerWith<AutoMoviePhysicsLooseSimulation.ISimulated>(
    {
      loose: bodies.map((_, index) => [
        ...stored.filter((_blocks, matter) => one.matters[matter].index === index).flat(),
        ...still.filter((_one, matter) => one.carried[matter].index === index).map(
          ({ block }) => block,
        ),
      ]),
      pieces: [],
      loads: [],
      pushed: [],
      events: [],
      end: [...end, ...still.map((own) => own.end)],
      depth: Math.max(...spans.flat().map(({ depth }) => depth)),
      step: Math.min(...spans.flat().map((frame) => frame.end - frame.start)),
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
