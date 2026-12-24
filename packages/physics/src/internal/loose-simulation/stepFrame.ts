import type { ILooseCase } from "./ILooseCase";
import type { ILooseFault } from "./ILooseFault";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseGrowth } from "./ILooseGrowth";
import type { ILooseSample } from "./ILooseSample";
import type { ILooseSevering } from "./ILooseSevering";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import type { ILooseStep } from "./ILooseStep";
import type { ILooseTrial } from "./ILooseTrial";
import type { ILooseWatch } from "./ILooseWatch";
import { ROUNDS } from "./ROUNDS";
import { blendPoints } from "./blendPoints";
import { cutStep } from "./cutStep";
import { dropJoints } from "./dropJoints";
import { findStrike } from "./findStrike";
import { halveStep } from "./halveStep";
import { joinGrowth } from "./joinGrowth";
import { prepareSpan } from "./prepareSpan";
import { readEnergy } from "./readEnergy";
import { reboundCords } from "./reboundCords";
import { sampleState } from "./sampleState";
import { slimState } from "./slimState";
import { standStep } from "./standStep";
import { stepLoose } from "./stepLoose";
import { stopState } from "./stopState";
import { strikeRigids } from "./strikeRigids";
import { sweepMeshes } from "./sweepMeshes";
import { tellGuesses } from "./tellGuesses";
import { tellInside } from "./tellInside";

/** Most halvings of a sixtieth of a second: steps of 1/7680 second, and of 1/15360 with sheets or volumes. */
const FINEST: readonly [strung: number, meshes: number] = [7, 8];

/** Fewest halvings with sheets or volumes, because their conditions are met once in each step. */
const COARSE: number = 4;

/** Places of sheets and volumes that are kept of a stretch. Their small steps lie closer than anything that is seen. */
const KEPT: number = 4;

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
 * passed a surface, when a touch, a break or a cut is not known to within the tolerance of time,
 * and when the errors of the steps add up to more than the tolerance for a second. A touch
 * that sinks in too deep is done anew with a firmer surface. Where the finest steps still have such
 * a fault, the stretch is made once more with what the rounds of each of them reached, and the
 * frame keeps the fault.
 *
 * Something firm stops a cord within two steps, and the spring that stands for it gives way by a
 * part of what the cord went in one of them. Where the errors are too great after such a stop a
 * firmer spring is tried first, and shorter steps only when it does not halve them.
 *
 * Where two solids strike each other the step ends, all speeds change at once, and another
 * step goes on from there. A cord that met something firm in a step gets the speed of its rebound behind it.
 *
 * Sheets and volumes are moved behind each step by {@link sweepMeshes}, which tells by itself how far it missed.
 * Where they sink in by more than the tolerance the steps are halved, because no spring stands for what is firm there.
 *
 * What an edge goes through, what is drawn too far and a joint that bears no more comes apart behind the step in
 * which it does. The next one goes on with the meshes and the joints that are left.
 *
 * @param settles Whether only the place of rest is wanted. All speeds are then set to 0
 *   whenever the energy of motion has passed its greatest value, and nothing rebounds or comes apart.
 * @param budget Operations that are left. They are counted down.
 * @returns `null` when no operations are left for it.
 * @reference Barnes, Form finding and analysis of tension structures by dynamic relaxation,
 *   Int. J. Space Structures 14, 1999: rest by the greatest energy of motion.
 */
export function stepFrame(
  whole: ILooseCase,
  given: ILooseSpan,
  from: ILooseState,
  start: number,
  end: number,
  settles: boolean,
  budget: { left: number },
): ILooseFrame | null {
  const { distance, time, meshes } = whole;
  const [coarse, finest]: readonly [number, number] = meshes
    ? [COARSE, FINEST[1]]
    : [0, FINEST[0]];
  const most: number = distance * (end - start);
  let { give } = from;
  let level: number = Math.max(coarse, from.level);
  let watch: ILooseWatch | null = null;
  let trial: ILooseTrial | null = null;
  /** The fault of the finest steps, with which the stretch is made at last. */
  let kept: ILooseFault | null = null;
  for (;;) {
    let one: ILooseCase = { ...whole, report: whole.report.open() };
    const lasts: number | null = kept ? ROUNDS : null;
    const count: number = 1 << level;
    /** Steps from one stored state to the next. */
    const stride: number = meshes ? Math.max(1, count / KEPT) : 1;
    const steps: ILooseStep[] = [];
    const cases: ILooseCase[] = [];
    const cuts: ILooseSevering[] = [];
    let growth: ILooseGrowth | null = null;
    let states: ILooseSample[] = [sampleState(one, from, start, "right")];
    let span: ILooseSpan = given;
    let state: ILooseState = { ...from, level, give };
    let depth: number = 0;
    /** Greatest depth that the small steps left. */
    let sinks: number = 0;
    let error: number = 0;
    let energy: number = readEnergy(one, from, start);
    let fault: ILooseFault | null = null;
    let begin: number = start;
    for (let turn: number = 0; turn < count && !fault;) {
      const stop: number = turn + 1 === count
        ? end
        : start + ((end - start) * (turn + 1)) / count;
      const long: ILooseStep | number = stepLoose(
        one,
        span,
        state,
        begin,
        stop,
        false,
        budget,
        lasts,
      );
      const strikes: boolean = !settles &&
        typeof long !== "number" &&
        long.hits.some((
        hit,
      ) => hit.strikes);
      let read: ILooseStep | number = strikes
        ? findStrike(one, span, state, begin, stop, budget, lasts)
        : long;
      if (budget.left < 0) return null;
      if (kept && typeof read === "number")
        read =
          typeof long === "number" ? standStep(one, state, begin, stop) : long;
      if (typeof read === "number") {
        fault =
          { value: read, reason: `the places still changed by ${read} metres in the last round` };
        continue;
      }
      let step: ILooseStep = read;
      depth = Math.max(depth, step.depth);
      if (span.meshes) {
        const { depth: own } = step;
        ({
          step,
          watch,
        } = sweepMeshes(one, span, state, step, begin, watch, budget));
        if (budget.left < 0) return null;
        if (step.depth > own) sinks = Math.max(sinks, step.depth);
      }
      if (!kept) {
        if (step.way > 1)
          fault =
            { value: step.way, reason: `something went ${step.way} times as far as its distance from a surface and what it may sink in` };
        else if (
          step.changed &&
          !strikes &&
          stop - begin > time &&
          level < finest &&
          !settles
        )
          fault =
            { value: stop - begin, reason: "a touch was not known in time" };
        if (step.error !== null) error += step.error;
        else if (!settles && !fault && !meshes) {
          const halved: number | null = halveStep(
            one,
            span,
            state,
            begin,
            step,
            strikes,
            budget,
          );
          if (halved === null)
            fault =
              { value: step.length, reason: `two steps of half of ${step.length} seconds did not settle` };
          else error += halved;
        }
      }
      if (strikes) {
        states.push(sampleState(one, step.state, step.second, "left"));
        const struck = strikeRigids(
          one,
          span.system,
          step.state,
          step.hits,
          step.second,
        );
        step = {
          ...step,
          ...struck,
          parted: [...step.parted, ...struck.parted],
          dropped: [...new Set([...step.dropped, ...struck.dropped])],
        };
      }
      const [touches, laps] = [
        step.touches.filter(({ pair: { item } }) => item >= 0),
        step.laps.filter(({ pair: { a } }) => a >= 0),
      ];
      const rebound = settles
        ? null
        : reboundCords(one, span, { ...step, touches, laps });
      if (rebound) {
        states.push(sampleState(one, step.state, step.second, "left"));
        step = {
          ...step, ...rebound, pushes: [...step.pushes, ...rebound.pushes],
          touches: [...rebound.touches, ...step.touches.filter((
            { pair: { item } },
          ) => item < 0)], laps: [...rebound.laps, ...step.laps.filter((
            { pair: { a } },
          ) => a < 0)],
        };
      }
      const before: ILooseState = state;
      ({ state } = step);
      if (settles) {
        const next: number = readEnergy(one, state, step.second);
        if (next < energy) state = stopState(one, state, step.second);
        energy = next < energy ? 0 : next;
      }
      steps.push(
        meshes
          ? { ...step, state: slimState(step.state, step.parted.length > 0) }
          : step,
      );
      cases.push(one);
      const cut = settles
        ? null
        : cutStep(one, before, state, begin, step.second);
      if (cut) ({ state } = cut);
      if (cut?.severed) {
        const { growth: own, cuts: made } = cut.severed;
        if (
          !kept &&
          !fault &&
          made.length > 0 &&
          step.length > time &&
          level < finest
        )
          fault = { value: step.length, reason: "a cut was not known in time" };
        ({ one } = cut.severed);
        watch = null;
        cuts.push(...made);
        growth = joinGrowth(growth, own);
        states =
          states.map((sample) => ({ ...sample, places: blendPoints(own, sample.places), speeds: blendPoints(own, sample.speeds) }));
      }
      const drops: boolean = !settles && step.dropped.length > 0;
      if (drops) {
        // The coordinates stop here, while the places go on.
        states.push(sampleState(one, state, step.second, "left"));
        ({ one, state } = dropJoints(one, state, step.dropped, step.second));
      }
      if (
        cut?.severed ||
        drops ||
        step.parted.length > 0 ||
        step.snapped.length > 0
      ) {
        span = prepareSpan(one, span.start, span.end, state);
        state = { ...state, step: 0 };
      }
      begin = step.second;
      if (begin === stop) ++turn;
      if (begin !== stop || strikes || rebound || drops || turn % stride === 0)
        states.push(sampleState(one, state, begin, "left"));
    }
    if (!kept) {
      // A soft touch swings, and shorter steps would only follow it more closely.
      if (!fault && depth > DEPTH[0] * distance) {
        give *= (DEPTH[1] * distance) / depth;
        continue;
      }
      if (
        !fault &&
        !settles &&
        error > most &&
        steps.some(({ touches }) => touches.some((
        touch,
      ) => touch.strikes))
      ) {
        if (trial === null || error < FIRMER[1] * trial.error) {
          trial = { error, give };
          give *= FIRMER[0];
          continue;
        }
        ({ give } = trial);
        trial = null;
      }
      if (!fault && sinks > distance)
        fault =
          { value: sinks, reason: `something still lay ${sinks} metres in what is firm` };
      if (!fault && !settles && error > most)
        fault =
          { value: error, reason: `the steps miss the laws by ${error} metres in ${end - start} seconds, and ${most} are allowed` };
      if (fault) {
        if (level === finest) kept = fault;
        else ++level;
        continue;
      }
    }
    for (const step of steps) {
      tellGuesses(one, step);
      tellInside(one, step);
    }
    whole.report.join(one.report);
    const lies: number = state.sunk.reduce(
      (deepest, own) => Math.max(deepest, own),
      Math.max(0, ...state.spots.map(({ sunk }) => sunk)),
    );
    const spare: boolean = !kept &&
      growth === null &&
      level > coarse &&
      error < SPARE * most &&
      steps.every((
      { changed, way },
    ) => !changed && way < 1 / 2);
    return {
      start,
      end,
      count,
      states,
      steps,
      cases,
      cuts,
      growth,
      one: growth || one.joints !== whole.joints
        ? { ...one, report: whole.report }
        : whole,
      span,
      depth: Math.max(depth, sinks) + lies,
      state: { ...state, level: spare ? level - 1 : level, give },
      fault: kept,
    };
  }
}
