import type { IAutoMovieStagingResult } from "@automovie/interface";

import { refuseInfluence } from "../influence/refuseInfluence";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseSample } from "./ILooseSample";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import type { ILooseStep } from "./ILooseStep";
import type { ILooseTrial } from "./ILooseTrial";
import { LOOSE } from "./LOOSE";
import { findStranger } from "./findStranger";
import { findStrike } from "./findStrike";
import { halveStep } from "./halveStep";
import { prepareSpan } from "./prepareSpan";
import { readEnergy } from "./readEnergy";
import { sampleState } from "./sampleState";
import { stepLoose } from "./stepLoose";
import { stopState } from "./stopState";
import { strikeRigids } from "./strikeRigids";

/** Most halvings of a sixtieth of a second: steps of 1/7680 second. */
const FINEST: number = 7;

/** Share of the tolerance that a touch may sink in, and the share that is aimed at when it does. */
const DEPTH: readonly [most: number, aimed: number] = [1 / 10, 1 / 20];

/** Share of its give that a surface keeps when a stop on it was not known well enough, and the share of the error that has to be left then. */
const FIRMER: readonly [give: number, left: number] = [1 / 8, 1 / 2];

/**
 * Share of the allowed error below which the next frame takes steps of twice the length. The
 * error of a second grows by four then, so the longer steps still have half of it left.
 */
const SPARE: number = 1 / 8;

/**
 * Step a stretch of at most a sixtieth of a second, with steps as long as the laws allow.
 *
 * Soon after a jump of the speeds the steps do not tell their error by themselves. Each of them
 * is made a second time in two halves, and the difference tells it.
 *
 * It is done anew with half the step when a step does not settle, when something may have
 * passed a surface, when a touch or a break is not known to within the tolerance of time,
 * and when the errors of the steps add up to more than the tolerance for a second. A touch
 * that sinks in too deep is done anew with a firmer surface.
 *
 * Something firm stops a cord within two steps, and the spring that stands for it gives way by a
 * part of what the cord went in one of them. Where the errors are too great after such a stop a
 * firmer spring is tried first, and shorter steps only when it does not halve them.
 *
 * Where two solids strike each other the step ends, all speeds change at once, and another
 * step goes on from there.
 *
 * @param settles Whether only the place of rest is wanted. All speeds are then set to 0
 *   whenever the energy of motion has passed its greatest value, and nothing rebounds.
 * @param budget Operations that are left. They are counted down.
 * @reference Barnes, Form finding and analysis of tension structures by dynamic relaxation,
 *   Int. J. Space Structures 14, 1999: rest by the greatest energy of motion.
 */
export function stepFrame(
  one: ILooseCase,
  given: ILooseSpan,
  from: ILooseState,
  start: number,
  end: number,
  settles: boolean,
  budget: { left: number },
): IAutoMovieStagingResult<ILooseFrame> {
  const { distance, time } = one;
  let { level, give } = from;
  let trial: ILooseTrial | null = null;
  for (;;) {
    const count: number = 1 << level;
    const steps: ILooseStep[] = [];
    const states: ILooseSample[] = [sampleState(one, from, start, "right")];
    let span: ILooseSpan = given;
    let state: ILooseState = { ...from, level, give };
    let depth: number = 0;
    let error: number = 0;
    let energy: number = readEnergy(one, from, start);
    let fault: { readonly value: number; readonly reason: string } | null = null;
    let begin: number = start;
    for (let turn: number = 0; turn < count && !fault;) {
      const stop: number = turn + 1 === count ? end : start + ((end - start) * (turn + 1)) / count;
      let read = stepLoose(one, span, state, begin, stop, false);
      if (!read.success) return read;
      if (typeof read.value !== "number") budget.left -= read.value.work;
      const strikes: boolean = !settles && typeof read.value !== "number" && read.value.hits.some((hit) => hit.strikes);
      if (strikes) read = findStrike(one, span, state, begin, stop, budget);
      if (!read.success) return read;
      if (budget.left < 0)
        return refuseInfluence(LOOSE, "undecided", begin, `at most ${one.props.most} operations`, `The operations were used up at second ${begin}.`, "Allow more of them, or ask for a shorter time.");
      if (typeof read.value === "number") {
        fault = { value: read.value, reason: `the places still changed by ${read.value} metres in the last round` };
        continue;
      }
      let step: ILooseStep = read.value;
      const stranger = findStranger(one, step);
      if (stranger) return stranger;
      if (step.way > 1) fault = { value: step.way, reason: `something went ${step.way} times as far as its distance from a surface and what it may sink in` };
      else if (step.changed && !strikes && stop - begin > time && level < FINEST && !settles) fault = { value: stop - begin, reason: "a touch was not known in time" };
      depth = Math.max(depth, step.depth);
      if (step.error !== null) error += step.error;
      else if (!settles && !fault) {
        const halved = halveStep(one, span, state, begin, step, strikes, budget);
        if (!halved.success) return halved;
        if (halved.value === null) fault = { value: step.length, reason: `two steps of half of ${step.length} seconds did not settle` };
        else error += halved.value;
      }
      if (strikes) {
        const struck = strikeRigids(one, span.system, step.state, step.hits, step.second);
        if (!struck.success) return struck;
        states.push(sampleState(one, step.state, step.second, "left"));
        step = { ...step, ...struck.value };
      }
      ({ state } = step);
      if (settles) {
        const next: number = readEnergy(one, state, step.second);
        if (next < energy) state = stopState(one, state, step.second);
        energy = next < energy ? 0 : next;
      }
      if (step.parted.length > 0) {
        const again = prepareSpan(one, span.start, span.end, state);
        if (!again.success) return again;
        span = again.value;
        state = { ...state, step: 0 };
      }
      steps.push(step);
      states.push(sampleState(one, state, step.second, "left"));
      begin = step.second;
      if (begin === stop) ++turn;
    }
    // A soft touch swings, and shorter steps would only follow it more closely.
    if (!fault && depth > DEPTH[0] * distance) {
      give *= (DEPTH[1] * distance) / depth;
      continue;
    }
    const most: number = distance * (end - start);
    if (!fault && !settles && error > most && steps.some(({ touches }) => touches.some((touch) => touch.strikes))) {
      if (trial === null || error < FIRMER[1] * trial.error) {
        trial = { error, give };
        give *= FIRMER[0];
        continue;
      }
      ({ give } = trial);
      trial = null;
    }
    if (!fault && !settles && error > most) fault = { value: error, reason: `the steps miss the laws by ${error} metres in ${end - start} seconds, and ${most} are allowed` };
    if (fault) {
      if (level === FINEST)
        return refuseInfluence(LOOSE, "undecided", [start, fault.value], "steps of 1/7680 second or longer", `Between seconds ${start} and ${end} steps of 1/7680 second are still too long: ${fault.reason}.`, "Move what leads less abruptly, take fewer pieces, or allow a greater tolerance.");
      ++level;
      continue;
    }
    const lies: number = state.sunk.reduce((deepest, one) => Math.max(deepest, one), Math.max(0, ...state.spots.map(({ sunk }) => sunk)));
    const spare: boolean = level > 0 && error < SPARE * most && steps.every(({ changed, way }) => !changed && way < 1 / 2);
    return { success: true, value: { start, end, count, states, steps, span, depth: depth + lies, state: { ...state, level: spare ? level - 1 : level, give } } };
  }
}
