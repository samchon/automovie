import { STATE } from "../free-flight/STATE";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { checkBalance } from "./checkBalance";
import { checkCords } from "./checkCords";
import { endBase } from "./endBase";
import { fitReach } from "./fitReach";
import { isKnownSecond } from "./isKnownSecond";
import { isQuiet } from "./isQuiet";
import { keepTurning } from "./keepTurning";
import { layLengths } from "./layLengths";
import { listFrames } from "./listFrames";
import { listKnownSeconds } from "./listKnownSeconds";
import { prepareSpan } from "./prepareSpan";
import { readMomenta } from "./readMomenta";
import { restoreLengths } from "./restoreLengths";
import { sampleState } from "./sampleState";
import { standFrame } from "./standFrame";
import { stepFrame } from "./stepFrame";
import { stopState } from "./stopState";
import { tellFaults } from "./tellFaults";
import { turnMarks } from "./turnMarks";
import { watchRest } from "./watchRest";

/**
 * Step everything that is loose from the begin of the request to its end.
 *
 * What rests is not stepped on. It stands exactly until something that leads moves or
 * something that is known changes. It rests when it has stayed for a while and its forces
 * balance there, so what only begins to move is stepped on.
 *
 * When the operations are used up, everything stands from there on.
 *
 * @param begins Whether the state comes without a memory. Then its places are brought to the
 *   lengths of what is firm before anything moves.
 * @returns The frames between each two known seconds, and the state at the end.
 */
export function runLoose(
  one: ILooseCase,
  given: ILooseState,
  begins: boolean,
  budget: { left: number },
): { readonly spans: readonly (readonly ILooseFrame[])[]; readonly state: ILooseState } {
  const seconds: readonly number[] = listKnownSeconds(one);
  const spans: ILooseFrame[][] = [];
  let state: ILooseState = given;
  let ended: boolean = false;
  for (let number: number = 0; number + 1 < seconds.length; ++number) {
    const [start, end]: [number, number] = [seconds[number], seconds[number + 1]];
    let span: ILooseSpan = prepareSpan(one, start, end, state);
    // A request that goes on where nothing changes keeps everything, as one request would.
    if (!ended && (number > 0 || begins || isKnownSecond(one, start))) {
      if (begins && number === 0)
        // The holds have to know which turn they keep. What touches is read where everything then lies.
        state = layLengths(one, { ...state, bonds: turnMarks({ ...one, report: one.report.open() }, span, state, start, true).bonds }, start, budget);
      const marks = turnMarks(one, span, state, start, begins && number === 0);
      // A law or a hold that begins makes the forces jump, so nothing before counts. A fluid
      // that begins to move along gets its momentum here and takes none from the body.
      const rigids: Float64Array = begins && number === 0 ? state.rigids : keepTurning(one, state, start);
      const momenta: Float64Array = readMomenta(one.rigids, rigids, start);
      state = { ...state, ...marks, rigids, momenta, momentaBefore: momenta, step: 0, rest: state.places, rigidsRest: rigids, since: start };
    }

    const frames: ILooseFrame[] = [];
    let kept: ILooseFrame | null = null;
    for (const [from, to] of listFrames(start, end)) {
      if (ended) {
        frames.push(standFrame(one, span, state, from, to));
        continue;
      }
      let rests: boolean = watchRest(one, state, from).rests && span.shape === null && isQuiet(one, from, to);
      if (rests && !kept && !isStopped(state)) {
        rests = checkBalance(one, state, from, budget);
        if (!rests) state = { ...state, rest: state.places, rigidsRest: state.rigids, since: from };
      }
      if (rests && kept) {
        const [still] = kept.states;
        frames.push({ ...kept, start: from, end: to, states: [{ ...still, second: from }, { ...still, second: to }], fault: null });
        continue;
      }
      let { places } = state;
      const own: Float64Array = state.lengths;
      const wide: Float64Array = fitReach(one, span, state, [from, to]);
      const read: ILooseFrame | null = stepFrame(one, span, { ...state, lengths: wide }, from, to, false, budget);
      if (!read) {
        ended = true;
        one.report.tell("undecided", from, `at most ${one.props.most} operations`, `The operations were used up at second ${from}, and the next round alone lacks ${-budget.left}. Everything that is loose stands from there on.`, "Allow more of them, or ask for a shorter time.");
        state = stopState(one, state, from);
        frames.push(standFrame(one, span, state, from, to));
        continue;
      }
      if (rests) {
        // The step only tells what is borne. The places stay as they are.
        state = stopState(one, state, from);
        const still = { ...sampleState(one, state, from, "right"), swings: new Float64Array(state.turns.length) };
        kept = { ...read, start: from, end: to, count: 1, states: [still, { ...still, second: to }], state };
        frames.push(kept);
        continue;
      }
      kept = null;
      frames.push(read);
      ({ span } = read);
      ({ state } = watchRest(one, { ...read.state, lengths: restoreLengths(read.state.lengths, own, wide) }, to));
      for (const step of read.steps) {
        checkCords(one, places, step.state, step.second - step.length, step.second);
        ({ places } = step.state);
      }
    }
    spans.push(frames);
    state = { ...state, bases: endBase(one, state.bases, end) };
  }
  tellFaults(one, spans.flat(), "");
  return { spans, state };
}

/** Whether a request goes on with what was found at rest before. */
function isStopped({ step, speeds, rigids }: ILooseState): boolean {
  return step === 0 && speeds.every((value) => value === 0) && rigids.every((value, k) => k % STATE < 7 || value === 0);
}
