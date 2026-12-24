import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { IFinding } from "../findings/IFinding";
import { STATE } from "../free-flight/STATE";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { checkBalance } from "./checkBalance";
import { checkCords } from "./checkCords";
import { checkReach } from "./checkReach";
import { endBase } from "./endBase";
import { isKnownSecond } from "./isKnownSecond";
import { isQuiet } from "./isQuiet";
import { layLengths } from "./layLengths";
import { listFrames } from "./listFrames";
import { listKnownSeconds } from "./listKnownSeconds";
import { prepareSpan } from "./prepareSpan";
import { readMomenta } from "./readMomenta";
import { readTies } from "./readTies";
import { sampleState } from "./sampleState";
import { stepFrame } from "./stepFrame";
import { stopState } from "./stopState";
import { turnMarks } from "./turnMarks";
import { watchRest } from "./watchRest";

/**
 * Step everything that is loose from the begin of the request to its end.
 *
 * What rests is not stepped on. It stands exactly until something that leads moves or
 * something that is known changes. It rests when it has stayed for a while and its forces
 * balance there, so what only begins to move is stepped on.
 *
 * @param begins Whether the state comes without a memory. Then its places are brought to the
 *   lengths of what is firm before anything moves.
 * @returns The frames between each two known seconds, the state at the end, and what of the begin
 *   could not be kept.
 */
export function runLoose(
  one: ILooseCase,
  given: ILooseState,
  begins: boolean,
  budget: { left: number },
): IAutoMovieStagingResult<{ readonly spans: readonly (readonly ILooseFrame[])[]; readonly state: ILooseState; readonly told: readonly IFinding[] }> {
  const seconds: readonly number[] = listKnownSeconds(one);
  const spans: ILooseFrame[][] = [];
  const told: IFinding[] = [];
  let state: ILooseState = given;
  for (let number: number = 0; number + 1 < seconds.length; ++number) {
    const [start, end]: [number, number] = [seconds[number], seconds[number + 1]];
    const prepared = prepareSpan(one, start, end, state);
    if (!prepared.success) return prepared;
    let span: ILooseSpan = prepared.value;
    // A request that goes on where nothing changes keeps everything, as one request would.
    if (number > 0 || begins || isKnownSecond(one, start)) {
      let marks = turnMarks(one, span, state, start, begins && number === 0);
      if (!marks.success) return marks;
      if (begins && number === 0) {
        // The holds have to know which turn they keep. What touches is read where everything then lies.
        const laid = layLengths(one, { ...state, bonds: marks.value.bonds }, start);
        if (!laid.success) return laid;
        told.push(...laid.value.told);
        ({ state } = laid.value);
        marks = turnMarks(one, span, state, start, true);
        if (!marks.success) return marks;
      }
      // A law or a hold that begins makes the forces jump, so nothing before counts. A fluid
      // that begins to move along gets its momentum here and takes none from the body.
      const momenta: Float64Array = readMomenta(one.rigids, state.rigids, start);
      state = { ...state, ...marks.value, momenta, momentaBefore: momenta, step: 0, rest: state.places, rigidsRest: state.rigids, since: start };
    }

    const frames: ILooseFrame[] = [];
    let kept: ILooseFrame | null = null;
    for (const [from, to] of listFrames(start, end)) {
      const spots: Float64Array = state.places.slice();
      readTies(one, to, "left", spots, null);
      const reached = checkReach(one, span, spots, state.rigids, state.lengths, to);
      if (!reached.success) return reached;
      let rests: boolean = watchRest(one, state, from).rests && span.shape === null && isQuiet(one, from, to);
      if (rests && !kept && !isStopped(state)) {
        const balances = checkBalance(one, state, from, budget);
        if (!balances.success) return balances;
        rests = balances.value;
        if (!rests) state = { ...state, rest: state.places, rigidsRest: state.rigids, since: from };
      }
      if (rests && kept) {
        const [still] = kept.states;
        frames.push({ ...kept, start: from, end: to, states: [{ ...still, second: from }, { ...still, second: to }] });
        continue;
      }
      let { places } = state;
      const read = stepFrame(one, span, state, from, to, false, budget);
      if (!read.success) return read;
      if (rests) {
        // The step only tells what is borne. The places stay as they are.
        state = stopState(one, state, from);
        const still = { ...sampleState(one, state, from, "right"), swings: new Float64Array(state.turns.length) };
        kept = { ...read.value, start: from, end: to, count: 1, states: [still, { ...still, second: to }], state };
        frames.push(kept);
        continue;
      }
      kept = null;
      frames.push(read.value);
      ({ span } = read.value);
      ({ state } = watchRest(one, read.value.state, to));
      for (const step of read.value.steps) {
        const met = checkCords(one, places, step.state, step.second - step.length, step.second);
        if (!met.success) return met;
        ({ places } = step.state);
      }
    }
    spans.push(frames);
    state = { ...state, bases: endBase(one, state.bases, end) };
  }
  return { success: true, value: { spans, state, told } };
}

/** Whether a request goes on with what was found at rest before. */
function isStopped({ step, speeds, rigids }: ILooseState): boolean {
  return step === 0 && speeds.every((value) => value === 0) && rigids.every((value, k) => k % STATE < 7 || value === 0);
}
