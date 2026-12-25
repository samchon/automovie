import type { ILooseCase } from "./ILooseCase";
import type { ILooseFault } from "./ILooseFault";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseGrowth } from "./ILooseGrowth";
import type { ILooseKnown } from "./ILooseKnown";
import type { ILooseSample } from "./ILooseSample";
import type { ILooseSevering } from "./ILooseSevering";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import type { ILooseStep } from "./ILooseStep";
import type { ILooseWatch } from "./ILooseWatch";
import { SAME as INSTANT } from "./SAME";
import { blendPoints } from "./blendPoints";
import { cutStep } from "./cutStep";
import { dropJoints } from "./dropJoints";
import { findStrike } from "./findStrike";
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

/** Steps of a second: with cords and rigid bodies alone, and with sheets or volumes, whose conditions are met once in each. */
const STEPS: readonly [strung: number, meshes: number] = [480, 960];

/** Share of a step that rounding adds to a stretch. */
const SAME: number = 1 / 1_024;

/** Places of sheets and volumes that are kept of a stretch. Their small steps lie closer than anything that is seen. */
const KEPT: number = 4;

/**
 * Step a stretch of at most a sixtieth of a second with a fixed number of small steps.
 *
 * Nothing is done anew. What the last round of a step still moved, what may have passed a surface and what lies
 * in something firm by more than the tolerance is the fault of the frame, which is told and played.
 *
 * Where two solids strike each other the step ends, all speeds change at once, and another
 * step goes on from there. A cord that met something firm in a step gets the speed of its rebound behind it.
 * Sheets and volumes are moved behind each step by {@link sweepMeshes}.
 *
 * What an edge goes through, what is drawn too far and a joint that is cut or bears no more comes apart behind the step in
 * which it does. The next one goes on with the meshes and the joints that are left.
 *
 * @param settles Whether only the place of rest is wanted. All speeds are then set to 0
 *   whenever the energy of motion has passed its greatest value, and nothing rebounds or comes apart.
 * @param budget Operations that are left. They are counted down.
 * @param known What the stretch before found near. It gets what this one found.
 * @returns `null` when no operations are left for it.
 * @reference Macklin, Storey, Lu, Terdiman, Chentanez, Jeschke and Müller, Small steps in physics simulation,
 *   SCA 2019: many small steps with few rounds in place of few steps with many.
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
  known: ILooseKnown = { span: null, watch: null },
): ILooseFrame | null {
  const { distance, meshes } = whole;
  const count: number = Math.max(
    1,
    Math.ceil(STEPS[meshes ? 1 : 0] * (end - start) - SAME),
  );
  /** Steps from one stored state to the next. */
  const stride: number = meshes ? Math.max(1, Math.floor(count / KEPT)) : 1;
  const steps: ILooseStep[] = [];
  const cases: ILooseCase[] = [];
  const cuts: ILooseSevering[] = [];
  let one: ILooseCase = whole;
  let growth: ILooseGrowth | null = null;
  let states: ILooseSample[] = [sampleState(one, from, start, "right")];
  let span: ILooseSpan = given;
  let state: ILooseState = from;
  let watch: ILooseWatch | null = known.span === given ? known.watch : null;
  let depth: number = 0;
  /** Greatest depth that the small steps left. */
  let sinks: number = 0;
  let energy: number = settles ? readEnergy(one, from, start) : 0;
  let fault: ILooseFault | null = null;
  let passed: boolean = false;
  let begin: number = start;
  for (let turn: number = 0; turn < count;) {
    const stop: number = turn + 1 === count
      ? end
      : start + ((end - start) * (turn + 1)) / count;
    const long: ILooseStep | null = stepLoose(
      one,
      span,
      state,
      begin,
      stop,
      false,
      budget,
    );
    const strikes: boolean = !settles &&
      (long?.hits.some((hit) => hit.strikes) ?? false);
    const read: ILooseStep | null = strikes
      ? findStrike(one, span, state, begin, stop, budget) ?? long
      : long;
    if (budget.left < 0) return null;
    let step: ILooseStep = read ?? standStep(one, state, begin, stop);
    if (!read)
      fault ??= { value: stop - begin, reason: "a step had no answer, so everything stood for it", passes: false };
    else if (read.left > distance)
      fault ??= { value: read.left, reason: `the places still changed by ${read.left} metres in the last round`, passes: false };
    depth = Math.max(depth, step.depth);
    if (span.meshes) {
      const { depth: own } = step;
      ({
        step,
        watch,
      } = sweepMeshes(one, span, state, step, begin, watch, budget, settles));
      if (budget.left < 0) return null;
      if (step.depth > own) sinks = Math.max(sinks, step.depth);
    }
    // What may have gone through another stays so, and what is left unmet the next steps meet.
    if (step.way > 1 && !passed) {
      passed = true;
      fault = { value: step.way, reason: `something went ${step.way} times as far as its distance from a surface and what it may sink in`, passes: true };
    }
    if (step.missed > distance)
      fault ??= { value: step.missed, reason: `what holds a sheet or a volume together was left ${step.missed} metres unmet`, passes: false };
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
    // A known cut takes its joint away with the step that ends there.
    const cutOff: readonly number[] = settles
      ? []
      : one.unlinks.flatMap(({ joint, second }) =>
          second <= step.second + INSTANT && one.joints[joint].off === null
            ? [joint]
            : [],
        );
    if (cutOff.length > 0)
      step = { ...step, dropped: [...new Set([...step.dropped, ...cutOff])] };
    const before: ILooseState = state;
    ({ state } = step);
    if (settles) {
      const next: number = readEnergy(one, state, step.second);
      if (next < energy) state = stopState(one, state, step.second);
      energy = next < energy ? 0 : next;
    }
    tellGuesses(one, step);
    tellInside(one, step);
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
      watch = null;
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
    if (
      begin !== stop ||
      strikes ||
      rebound ||
      drops ||
      turn === count ||
      turn % stride === 0
    )
      states.push(sampleState(one, state, begin, "left"));
  }
  if (sinks > distance)
    fault ??= { value: sinks, reason: `something still lay ${sinks} metres in what is firm`, passes: false };
  known.span = span;
  known.watch = watch;
  const lies: number = state.sunk.reduce(
    (deepest, own) => Math.max(deepest, own),
    Math.max(0, ...state.spots.map(({ sunk }) => sunk)),
  );
  return {
    start,
    end,
    count,
    states,
    steps,
    cases,
    cuts,
    growth,
    one,
    span,
    depth: Math.max(depth, sinks) + lies,
    state,
    fault,
  };
}
