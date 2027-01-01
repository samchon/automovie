import { STATE } from "../free-flight/STATE";
import type { IJointSwing } from "./IJointSwing";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFault } from "./ILooseFault";
import type { ILooseFlight } from "./ILooseFlight";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseGrowth } from "./ILooseGrowth";
import type { ILooseKnown } from "./ILooseKnown";
import type { ILooseParting } from "./ILooseParting";
import type { ILooseSample } from "./ILooseSample";
import type { ILooseSevering } from "./ILooseSevering";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import type { ILooseStep } from "./ILooseStep";
import type { ILooseWatch } from "./ILooseWatch";
import * as same from "./SAME";
import { SETTLED } from "./SETTLED";
import { aimAtParting } from "./aimAtParting";
import { blendPoints } from "./blendPoints";
import { carryJointSwing } from "./carryJointSwing";
import { cutStep } from "./cutStep";
import { dropJoints } from "./dropJoints";
import { findCellFault } from "./findCellFault";
import { findLapCrossing } from "./findLapCrossing";
import { findStrike } from "./findStrike";
import { flyIndependentRigids } from "./flyIndependentRigids";
import { joinGrowth } from "./joinGrowth";
import { listJointSwings } from "./listJointSwings";
import { listLocked } from "./listLocked";
import { listNearLaps } from "./listNearLaps";
import { ownsImpulse } from "./ownsImpulse";
import { prepareSpan } from "./prepareSpan";
import { pushLooseRigids } from "./pushLooseRigids";
import { readEnergy } from "./readEnergy";
import { readMomenta } from "./readMomenta";
import { readTies } from "./readTies";
import { reboundCords } from "./reboundCords";
import { sampleState } from "./sampleState";
import { separateJointSpan } from "./separateJointSpan";
import { slimState } from "./slimState";
import { standStep } from "./standStep";
import { stepLoose } from "./stepLoose";
import { stopState } from "./stopState";
import { strikeRigids } from "./strikeRigids";
import { sweepMeshes } from "./sweepMeshes";
import { tellGuesses } from "./tellGuesses";
import { tellInside } from "./tellInside";
import { tellOpenLimit } from "./tellOpenLimit";
import { turnsEvenly } from "./turnsEvenly";

/**
 * Upper substep rates (Hz) for rigid things alone, with cords, and with sheets or volumes.
 *
 * @reference [Box2D](https://box2d.org/documentation/hello.html): four small steps in a sixtieth of a second for rigid bodies.
 */
const MAX_STEPS: Readonly<Record<"rigid" | "strung" | "meshes", number>> = {
  rigid: 240,
  strung: 480,
  meshes: 960,
};

/** Share of a step that rounding adds to a stretch. */
const SAME: number = 1 / 1_024;

/**
 * Step a stretch of at most a sixtieth of a second with a fixed number of small steps.
 *
 * A rigid step that fails to settle or could pass a surface retries over a shorter time. What the last
 * round of a step still moved then, what may have passed a surface and what lies in something firm by more than
 * the tolerance is the fault of the frame, which is told and played.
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
 * @param independent Whether this request can advance independent joints. A rest load still needs a solve.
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
  independent: boolean = false,
  drift?: ILooseFlight["drift"],
): ILooseFrame | null {
  const { distance, meshes } = whole;
  const full: number = chooseStepCount(
    whole,
    given,
    from,
    start,
    end,
    settles,
  );
  const swings: ReadonlyMap<number, IJointSwing> | null = !settles && independent && whole.joints.length
    ? listJointSwings(whole, given, from, start, end, full, budget, known)
    : null;
  const alone: boolean = swings !== null && swings.size === whole.rigids.length;
  let span: ILooseSpan = given;
  if (swings && !alone) {
    const prepared = known.independent!;
    if (!prepared.reduced || !prepared.reduced.system.rigids.every((node, i) => (node < 0) === swings.has(i))) {
      prepared.reduced?.release?.();
      prepared.reduced = separateJointSpan(whole, given, swings);
    }
    span = prepared.reduced;
  }
  const count: number = alone && !meshes ? 1 : span === given
    ? full
    : chooseStepCount(whole, span, from, start, end, settles);
  /** Least length of a step that a crossing makes shorter, and length of the step in which a joint or a hold parts. */
  const shortest: number = (end - start) / (count * (1 << MAX_EVENT_SPLITS));
  const finest: number = Math.max(whole.time, shortest);
  // Each accepted step delimits a Hermite interval in the motion that
  // storeStates and storeRigids must fit. A fixed sampling stride would
  // erase projections and extrema before either fit can bound its error.
  const steps: ILooseStep[] = [];
  const cases: ILooseCase[] = [];
  const cuts: ILooseSevering[] = [];
  let one: ILooseCase = whole;
  let growth: ILooseGrowth | null = null;
  // A free root takes its impulse before the first contact search. Keep
  // coupled pushes in the solve so joints and holds can transmit reactions.
  let state = !settles && start === span.start && span.pushes.length > 0 &&
    whole.masses.length === 0 && !whole.joints.some(({ off }) => off === null) &&
    !whole.rigids.some(({ watch }) => watch) && !span.system.holds.some((node) => node >= 0)
    ? pushLooseRigids(one, span, from, start)
    : from;
  const afterPush: ILooseSpan | null = state === from ? null : { ...span, pushes: [] };
  // Nobody sees the way to a rest.
  let states: ILooseSample[] = settles
    ? []
    : [sampleState(one, state, start, "right")];
  let watch: ILooseWatch | null = known.span === given ? known.watch : null;
  let depth: number = 0;
  /** Greatest depth that the small steps left. */
  let sinks: number = 0;
  let energy: number = settles ? readEnergy(one, from, start) : 0;
  let fault: ILooseFault | null = null;
  let cellFault: ILooseFault | null = null;
  let passed: boolean = false;
  let begin: number = start;
  let splitInTurn: number = 0;
  let strikeSplits: number = 0;
  /** What the step before put on a hold or a joint, over what that bears, or `null` where it is not known. */
  let loaded: number | null = null;
  /** The earliest known second of this turn at which one parts. */
  let partsBy: ILooseParting | null = null;
  /** Index and duration of a TR-BDF2 first half-step awaiting its paired BDF-2 second half-step for momentum-exact load weighting. */
  let startupHalfIndex: number = -1;
  let startupHalfLength: number = 0;
  const flownRigids =
    !settles && !swings && one.cords.length === 0 && one.rigids.length > 0 && span.meshes !== null
      ? flyIndependentRigids(one, span, state, start, end, drift)
      : null;
  for (let turn: number = 0; turn < count;) {
    const stop: number = turn + 1 === count
      ? end
      : start + ((end - start) * (turn + 1)) / count;
    const skipStepLoose: boolean =
      alone || (one.cords.length === 0 &&
      (one.rigids.length === 0 || flownRigids !== null) &&
      span.meshes !== null);
    let strikes: boolean = false;
    let tookStartupHalf: boolean = false;
    let solvedStepLoose: boolean = false;
    let step: ILooseStep;
    if (skipStepLoose) {
      const places: Float64Array = one.ties.length > 0
        ? state.places.slice()
        : state.places;
      const speeds: Float64Array = one.ties.length > 0
        ? state.speeds.slice()
        : state.speeds;
      if (one.ties.length > 0) readTies(one, stop, "left", places, speeds);
      let rigids: Float64Array = state.rigids;
      let momenta: Float64Array = state.momenta;
      if (flownRigids !== null) {
        rigids = new Float64Array(state.rigids.length);
        flownRigids(stop, rigids);
        momenta = readMomenta(one.rigids, rigids, stop);
      }
      step = {
        second: stop,
        length: stop - begin,
        state: {
          ...state,
          places,
          speeds,
          rigids,
          rigidsBefore: state.rigids,
          momenta,
          momentaBefore: state.momenta,
          step: alone && !meshes ? 0 : stop - begin,
          ...(alone ? { jumped: false } : {}),
        },
        touches: [],
        laps: [],
        unlapped: [],
        hits: [],
        strikes: [],
        loads: [],
        pushes: [],
        left: 0,
        way: 0,
        missed: 0,
        depth: 0,
        parted: [],
        dropped: [],
        snapped: [],
        loosened: [],
        freed: [],
      };
    } else {
      // Smooth 2nd-order L-stable TR-BDF2 startup on dynamic rigid bodies avoids the BDF-1 -> BDF-2 2x
      // acceleration spike while recording both half-steps (and their reaction loads) with actual durations.
      // Also restart via TR-BDF2 whenever the nominal substep exceeds stepLoose's maximum BDF-2 ratio (2x),
      // which would otherwise fall back to 1st-order BDF-1 after a finer frame or event split.
      const needsStartup: boolean =
        state.step === 0 ||
        stop - begin > MAX_BDF2_RATIO * state.step * (1 + SETTLED);
      const hasImpulseAtBegin: boolean =
        begin === span.start &&
        (span.pushes.length > 0 ||
          one.pushes.some(
            ({ law }) =>
              law.type === "impulse" &&
              ownsImpulse(one.props.interval.start, begin, law.during.start),
          ));
      const hasBreakableHold: boolean =
        span.system.holds.some(
          (node, hold) => node >= 0 && one.holds[hold]!.breaks !== null,
        ) ||
        (span.meshes !== null &&
          (span.meshes.pins.some(({ hold }) => one.holds[hold]!.breaks !== null) ||
            span.meshes.holds.some((hold) => one.holds[hold]!.breaks !== null)));
      let read: ILooseStep | null = null;
      if (
        splitInTurn === 0 &&
        strikeSplits === 0 &&
        !settles &&
        !state.jumped &&
        !hasImpulseAtBegin &&
        needsStartup &&
        one.rigids.length > 0 &&
        !hasBreakableHold
      ) {
        const mid: number = begin + 0.5 * (stop - begin);
        const half: ILooseStep | null = stepLoose(
          one,
          span,
          state,
          begin,
          mid,
          false,
          budget,
          undefined,
          true,
        );
        if (budget.left < 0) return null;
        if (
          half &&
          half.state.step > 0 &&
          half.left <= distance &&
          half.way <= 1 &&
          !half.state.jumped &&
          half.loosened.length === 0 &&
          half.freed.length === 0 &&
          half.unlapped.length === 0 &&
          !half.hits.some((hit) => hit.strikes) &&
          !half.touches.some((touch) => touch.strikes) &&
          !half.laps.some((lap) => lap.strikes)
        ) {
          read = half;
          // Behind a step in which something comes apart everything begins anew, so no second half belongs to it.
          tookStartupHalf =
            half.parted.length === 0 && half.dropped.length === 0 && half.snapped.length === 0;
          ++splitInTurn;
        }
      }
      if (read === null) {
        const since: ILooseState = state;
        const [now, held, woven]: [number, ILooseCase, ILooseSpan] = [
          begin, one, begin === start && afterPush ? afterPush : span,
        ];
        /** Solids that strike push nothing where the strike is searched, and a step without a strike is the same either way. */
        const solve = (to: number): ILooseStep | null =>
          stepLoose(held, woven, since, now, to, !settles && strikeSplits < MAX_STRIKE_SPLITS, budget);
        /** End a step at its strike, if it has one. */
        const strike = (step: ILooseStep | null): ILooseStep | null => {
          strikes = !settles && (step?.hits.some((hit) => hit.strikes) ?? false);
          if (!strikes || strikeSplits >= MAX_STRIKE_SPLITS) return step;
          const found: ILooseStep | null = findStrike(held, woven, since, now, step!.second, budget, step!) ??
            (budget.left < 0 ? null : stepLoose(held, woven, since, now, step!.second, false, budget));
          if (found && found.second < stop) ++strikeSplits;
          return found;
        };
        read = strike(solve(partsBy === null ? stop : aimAtParting(begin, loaded, partsBy, finest)));
        const crosses: boolean = span.weave.crosses.size > 0;
        // A swept crossing can need a shorter step. A position residual
        // alone is reported below and never advances a different clock.
        // What goes evenly goes as far as its distance in the length over that way.
        while (!strikes && read && !one.meshes && one.cords.length === 0 &&
          read.way > 1 && read.length > shortest && splitInTurn < MAX_EVENT_SPLITS) {
          const part: ILooseStep | null = solve(
            begin +Math.max(shortest, (read.length * (1 - SAME)) / read.way),
          );
          if (!part || (settles && part.hits.some((hit) => hit.strikes))) break;
          read = strike(part);
          ++splitInTurn;
        }
        // The load that parts a joint or a hold is known at the end of a step alone, so the step in which it parts is as short as a second is told.
        while (
          !strikes &&
          !crosses &&
          read &&
          read.parted.length + read.dropped.length > 0 &&
          read.length > finest
        ) {
          partsBy = {
            second: read.second,
            loaded: read.loaded ?? null,
            isSlow: partsBy !== null && read.length > (partsBy.second - begin) / 2,
          };
          const part: ILooseStep | null = solve(aimAtParting(begin, loaded, partsBy, finest));
          if (
            !part ||
            part.left > distance ||
            part.way > 1 ||
            part.hits.some((
            hit,
          ) => hit.strikes)
          )
            break;
          read = part;
        }
        if (partsBy !== null && read) {
          const open: number = partsBy.second - begin;
          partsBy = read.parted.length + read.dropped.length > 0 || read.length >= open
            ? null
            : { ...partsBy, isSlow: read.length < open / 2 };
        }
      }
      // Split a substep where thin or fast cords would cross between two instants so writeLaps catches the touch.
      if (
        splitInTurn < MAX_EVENT_SPLITS &&
        !strikes &&
        read &&
        read.way > 1 &&
        span.weave.crosses.size > 0 &&
        budget.left >= 0
      ) {
        const dtStep: number = read.length; // The effective step can end before the nominal stop.
        const crossing =
          read.lapCrossing !== undefined
            ? read.lapCrossing
            : findLapCrossing(
                one,
                span.weave,
                listNearLaps(one, span.weave, state, dtStep),
                state.places,
                read.state.places,
                { initial: state.speeds, final: read.state.speeds, start: begin, end: read.second },
              );
        if (crossing !== null) {
          // Aim slightly past first contact (by 1/4 of crossing clearance) so both cords touch at the split instant.
          let maxRel: number = 0;
          for (let k: number = 0; k < state.places.length; k += 3) {
            const dx: number = read.state.places[k]! - state.places[k]!;
            const dy: number = read.state.places[k + 1]! - state.places[k + 1]!;
            const dz: number = read.state.places[k + 2]! - state.places[k + 2]!;
            const d: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
            if (d > maxRel) maxRel = d;
          }
          const extra: number = maxRel > 0
            ? Math.min(0.125, (0.25 * crossing.near) / maxRel)
            : 0;
          const rawShare: number = crossing.share + extra;
          const hitShare: number = Math.min(
            1 - 1 / 1024,
            Math.max(1 / 1024, rawShare),
          );
          // A prior split may already have shortened this turn. The
          // crossing share belongs to the actual accepted interval.
          const splitEnd: number = begin + hitShare * read.length;
          if (splitEnd > begin && splitEnd < read.second) {
            const splitStep: ILooseStep | null = stepLoose(
              one,
              span,
              state,
              begin,
              splitEnd,
              false,
              budget,
            );
            if (splitStep && splitStep.way <= 1) {
              read = splitStep;
              ++splitInTurn;
            }
          }
        }
      }
      if (budget.left < 0) return null;
      solvedStepLoose = read !== null;
      step = read ?? standStep(one, state, begin, stop);
      if (!read)
        fault ??=
          { value: stop - begin, reason: "a step had no answer, so everything stood for it", passes: false };
      else if (read.left > distance)
        fault ??=
          { value: read.left, reason: `the places still changed by ${read.left} metres in the last round`, passes: false };
      else if (strikes) {
        let strikeSinks: number = 0;
        for (const hit of read.hits)
          if (hit.strikes && hit.sinks > strikeSinks) strikeSinks = hit.sinks;
        if (strikeSinks > distance)
          fault ??=
            { value: strikeSinks, reason: `an impact still lay ${strikeSinks} metres deep before it was caught`, passes: false };
      }
    }
    if (swings) {
      // A mesh-only step shares the old buffers. Keep every earlier state
      // intact, including the multistep history read on rejoining.
      const next: ILooseState = {
        ...step.state,
        rigids: step.state.rigids.slice(),
        momenta: step.state.momenta.slice(),
        turns: step.state.turns.slice(),
        turnsBefore: state.turns,
        grips: step.state.grips.slice(),
        sides: step.state.sides.slice(),
        pulls: step.state.pulls.slice(),
      };
      for (const [number, { child }] of one.joints.entries()) {
        const swing: IJointSwing | undefined = swings.get(child);
        if (swing) carryJointSwing(one, next, number, swing, step.second);
      }
      step = { ...step, state: next };
    }
    depth = Math.max(depth, step.depth);
    if (span.meshes) {
      one.work?.debit("operations");
      const { depth: own } = step;
      const projected = span.weave.crosses.size ? step.state : null;
      ({
        step,
        watch,
      } = sweepMeshes(one, span, state, step, begin, watch, budget, settles, fault === null));
      if (budget.left < 0) return null;
      // Check accepted positions before the stored step drops them. A previous
      // residual can suppress further strain measurements but cannot prove orientation.
      if (one.meshes?.volumes.length)
        cellFault ??= findCellFault(one.meshes.volumes, step.state.places, steps.length + 1, step.second);
      if (step.depth > own) sinks = Math.max(sinks, step.depth);
      // A mesh projection can change a cord after stepLoose checked it.
      // Recheck only changed cord rows, using the same rules at the start.
      if (span.weave.crosses.size && step.way <= 1 && projected) {
        for (let k: number = 0; k < 3 * one.strung; ++k) {
          if (projected.places[k] === step.state.places[k] && projected.speeds[k] === step.state.speeds[k]) continue;
          const lapCrossing = findLapCrossing(
            one, span.weave, listNearLaps(one, span.weave, state, step.length),
            state.places, step.state.places,
            { initial: state.speeds, final: step.state.speeds, start: begin, end: step.second },
          );
          if (lapCrossing) step = { ...step, lapCrossing, way: 2 };
          break;
        }
      }
    }
    // What may have gone through another stays so, and what is left unmet the next steps meet.
    if (step.way > 1 && !passed) {
      passed = true;
      fault = step.meshCrossing ?? (
        step.rigidCrossing
          ? { value: step.second, reason: `solids ${step.rigidCrossing.a} and ${step.rigidCrossing.b} may have crossed between seconds ${begin} and ${step.second}`, passes: true }
          : step.facetPassing
          ? { value: step.second, reason: `triangle ${step.facetPassing.facet} may have passed through solid ${step.facetPassing.solid} between seconds ${begin} and ${step.second}`, passes: true }
          : step.lapCrossing
          ? { value: step.lapCrossing.share, reason: `two cords may have crossed in the step from ${begin} to ${step.second} seconds starting at share ${step.lapCrossing.share}`, passes: true }
          : step.way === Infinity
          ? { value: step.second, reason: `the relative travel had no finite bound between seconds ${begin} and ${step.second}`, passes: true }
          : { value: step.way, reason: `something went ${step.way} times as far as its distance from a surface and what it may sink in`, passes: true });
    }
    if (step.missed > distance)
      fault ??=
        { value: step.missed, reason: `what holds a sheet or a volume together was left ${step.missed} metres unmet`, passes: false };
    // An impact at the end belongs to what comes behind the way of the step.
    tellInside(one, step, state.rigids, settles);
    if (!settles) for (const open of step.opens ?? []) tellOpenLimit(one.report, open);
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
          second <= step.second + same.SAME && one.joints[joint].off === null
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
    // For 2-stage TR-BDF2 startup (stage 1: p1 - p0 = h1 * F1; stage 2 BDF-2: p2 - near*p1 - far*p0 = reach * F2),
    // p2 - p0 = (near * h1) * F1 + reach * F2 (for equal halves: (4/3)h * F1 + (2/3)h * F2).
    if (startupHalfIndex >= 0) {
      let switchedLocks: boolean = false;
      if (one.locks.length > 0) {
        const nowLocked = listLocked(one, begin);
        const prevLocked = listLocked(one, begin - before.step);
        switchedLocks =
          prevLocked.size !== nowLocked.size ||
          [...nowLocked].some((coordinate) => !prevLocked.has(coordinate));
      }
      if (
        solvedStepLoose &&
        !switchedLocks &&
        before.step > 0 &&
        !step.state.jumped &&
        step.length <= 2 * startupHalfLength * (1 + SETTLED)
      ) {
        const r: number = step.length / startupHalfLength;
        const denom: number = 1 + 2 * r;
        const nearWeight: number = ((1 + r) * (1 + r)) / denom;
        const reachWeight: number = (step.length * (1 + r)) / denom;
        steps[startupHalfIndex] = {
          ...steps[startupHalfIndex]!,
          loadLength: nearWeight * startupHalfLength,
        };
        step = { ...step, loadLength: reachWeight };
      }
      startupHalfIndex = -1;
      startupHalfLength = 0;
    }
    const storedStep: ILooseStep = meshes
      ? { ...step, state: slimState(step.state, step.parted.length > 0) }
      : step;
    steps.push(storedStep);
    if (!skipStepLoose && tookStartupHalf) {
      startupHalfIndex = steps.length - 1;
      startupHalfLength = step.length;
    }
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
      span.release?.();
      span = prepareSpan(one, span.start, span.end, state);
      state = { ...state, step: 0 };
    }
    begin = step.second;
    loaded = step.loaded ?? null;
    if (begin === stop) {
      ++turn;
      splitInTurn = 0;
      strikeSplits = 0;
      partsBy = null;
    }
    // Keep the outgoing state even at the same second as the incoming
    // state of a strike, rebound or release. A mesh projection can also
    // move a point out and back between two frame boundaries.
    if (!settles) states.push(sampleState(one, state, begin, "left", meshes ? states.at(-1) : undefined));
  }
  if (sinks > distance)
    fault ??=
      { value: sinks, reason: `something still lay ${sinks} metres in what is firm`, passes: false };
  if (swings) span = given;
  if (from.swingErrors || swings) {
    const errors: Map<number, IJointSwing.IError | null> = new Map();
    if (from.swingErrors)
      for (const child of from.swingErrors.keys()) errors.set(child, null);
    if (swings)
      for (const [child, { error }] of swings) if (error) errors.set(child, error);
    if (errors.size) state = { ...state, swingErrors: errors };
  }
  known.span = span;
  known.watch = watch;
  // A mesh step can span several turns of an unrelated free rigid. Keep the
  // extra root samples without resampling the mesh or changing its solver.
  let rigidCuts: ILooseFrame["rigidCuts"];
  if (flownRigids && flownRigids.seconds.size > 0) {
    const sampled = new Set(states.map(({ second }) => second));
    rigidCuts = [...flownRigids.seconds].filter((second) => !sampled.has(second))
      .sort((a, b) => a - b)
      .map((second) => {
        const rigids = new Float64Array(from.rigids.length);
        flownRigids(second, rigids);
        return { second, side: "left" as const, rigids };
      });
  }
  const lies: number = [...state.marks.values(), ...state.spots].reduce(
    (deepest, { sunk }) => Math.max(deepest, sunk),
    0,
  );
  return {
    start,
    end,
    count,
    ...(swings ? { swings } : {}),
    ...(flownRigids ? { flight: flownRigids.flight } : {}),
    ...(rigidCuts?.length ? { rigidCuts } : {}),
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
    ...(cellFault ? { cellFault } : {}),
  };
}

/** Maximum step-size increase ratio supported by variable-step BDF-2 in `stepLoose`. */
const MAX_BDF2_RATIO: number = 2;

/** Maximum impact-localization splits allowed within one nominal substep to bound Zeno/chatter cascades. */
const MAX_STRIKE_SPLITS: number = 8;

/** Shorter steps allowed to locate a crossing within a step, whose shortest is as many halvings of it. */
const MAX_EVENT_SPLITS: number = 4;

/** Derive substep count for `[start, end]` from physical CFL, contact/constraint activity, and tolerance. */
function chooseStepCount(
  one: ILooseCase,
  span: ILooseSpan,
  from: ILooseState,
  start: number,
  end: number,
  _settles: boolean,
): number {
  const dt: number = end - start;
  const { meshes, cords, rigids, holds, distance, props: { gravity } } = one;
  if (meshes) {
    // Preserve full XPBD compliance for sheets and volumes; stepLoose is already skipped when cords/rigids are absent or flown.
    return Math.max(1, Math.ceil(MAX_STEPS.meshes * dt - SAME));
  }
  // Rolling resistance couples the normal force to a moment. A joint or
  // a common load can likewise transfer a correction between free links.
  // Choose their clock before solving so residuals cannot change time.
  const active: number = span.system.activeRigids ?? rigids.length;
  const jointed: boolean = span.system.joints.some((node) => node >= 0);
  const coupled: boolean = active > 1 && (
    jointed ||
    span.system.holds.some((node) => node >= 0) ||
    span.outside.some((reader) => reader !== null)
  );
  const cheapCritical: boolean = coupled ||
    cords.some(({ cord }) => cord.breaks !== undefined) ||
    span.outside.some((reader) => reader?.limits.length) ||
    (active > 0 &&
      span.meets.some(({ rule }) => rule.layers.length > 0 || rule.rolling > 0));
  // Resolve a possible tear or a changing axis within the requested clock tolerance.
  const changing: boolean = !cheapCritical &&
    active > 0 &&
    !turnsEvenly(one, from, start, end, span.system.rigids);
  const critical: boolean = cheapCritical || changing;
  const maxRate: number = critical
    ? Math.max(
        MAX_STEPS.strung,
        Math.min(MAX_STEPS.meshes, 1 / one.time),
      )
    : MAX_STEPS[cords.length > 0 ? "strung" : "rigid"];
  const hasClosing: boolean = holds.some(
    (hold) => hold.closes !== undefined && hold.closes > 0 && start < hold.during.start + hold.closes,
  );
  const hasContactsOrConstraints: boolean =
    critical ||
    span.pairs.length > 0 ||
    span.meets.length > 0 ||
    span.system.holds.some((node) => node >= 0) ||
    span.pushes.length > 0 ||
    span.outside.some((outside) => outside !== null) ||
    hasClosing ||
    jointed ||
    cords.length > 0;
  if (hasContactsOrConstraints)
    return Math.max(1, Math.ceil(maxRate * dt - SAME));

  let maxSpeed: number = 0;
  let minReach: number = Infinity;
  for (let r: number = 0; r < rigids.length; ++r) {
    if (span.system.rigids[r] < 0) continue;
    const at: number = STATE * r;
    const reach: number = rigids[r]!.reach;
    if (reach > 0 && reach < minReach) minReach = reach;
    const vx: number = from.rigids[at + 7]!;
    const vy: number = from.rigids[at + 8]!;
    const vz: number = from.rigids[at + 9]!;
    const wx: number = from.rigids[at + 10]!;
    const wy: number = from.rigids[at + 11]!;
    const wz: number = from.rigids[at + 12]!;
    const spd: number =
      Math.sqrt(vx * vx + vy * vy + vz * vz) +
      reach * Math.sqrt(wx * wx + wy * wy + wz * wz);
    if (spd > maxSpeed) maxSpeed = spd;
  }
  const gMag: number = Math.sqrt(
    gravity.x * gravity.x + gravity.y * gravity.y + gravity.z * gravity.z,
  );
  const vBound: number = maxSpeed + gMag * dt;
  const charLen: number = minReach === Infinity ? distance : minReach;
  const cflSteps: number = charLen > 0
    ? Math.ceil((vBound * dt) / (0.25 * charLen))
    : 1;
  const maxSteps: number = Math.max(1, Math.ceil(maxRate * dt - SAME));
  return Math.min(maxSteps, Math.max(1, cflSteps));
}
