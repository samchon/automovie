import type { IDrift } from "../free-flight/IDrift";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFlight } from "./ILooseFlight";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseFresh } from "./ILooseFresh";
import type { ILooseKnown } from "./ILooseKnown";
import type { ILooseResponse } from "./ILooseResponse";
import type { ILooseSevered } from "./ILooseSevered";
import type { ILooseRuleCache } from "./ILooseRuleCache";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import type { ILooseStep } from "./ILooseStep";
import { MOVES } from "./MOVES";
import { endBase } from "./endBase";
import { fitReach } from "./fitReach";
import { flyFrame } from "./flyFrame";
import { isKnownSecond } from "./isKnownSecond";
import { isQuiet } from "./isQuiet";
import { joinGrowth } from "./joinGrowth";
import { keepTurning } from "./keepTurning";
import { layLengths } from "./layLengths";
import { listFrames } from "./listFrames";
import { listKnownSeconds } from "./listKnownSeconds";
import { measureApart } from "./measureApart";
import { openLines } from "./openLines";
import { prepareSpan } from "./prepareSpan";
import { readMomenta } from "./readMomenta";
import { restoreLengths } from "./restoreLengths";
import { rideFrame } from "./rideFrame";
import { sampleState } from "./sampleState";
import { standFrame } from "./standFrame";
import { stepFrame } from "./stepFrame";
import { stopState } from "./stopState";
import { tellFaults } from "./tellFaults";
import { turnLaps } from "./turnLaps";
import { turnMarks } from "./turnMarks";
import { watchRest } from "./watchRest";

/**
 * Step everything that is loose from the begin of the request to its end.
 *
 * What rests is not stepped on. It stands exactly until something that leads moves or
 * something that is known changes. It rests when it has stayed for a while.
 *
 * Bodies that are alone in the air are not stepped either. They go by their flight until something is near.
 * What lies on something that leads goes along with it, as long as the touch can give the forces of that.
 *
 * When the operations are used up, everything stands from there on.
 *
 * @param moving The request with all known lines of cuts laid in.
 * @param begins Whether the state comes without a memory. Then its places are brought to the
 *   lengths of what is firm before anything moves.
 * @param rested Whether everything was already seen to rest there with everything that leads standing still. It is
 *   not watched again until something that leads moves. One picture is stepped all the same, because a search for the
 *   rest lets nothing come apart and tells no load.
 * @param responses Transitions to compare against the final fitted curves, when available.
 * @returns The frames between each two known seconds, and the request and the state at the end.
 */
export function runLoose(
  moving: ILooseCase,
  given: ILooseState,
  begins: boolean,
  budget: { left: number },
  fresh: ILooseFresh = { matters: new Set(), groups: new Set() },
  rested: boolean = false,
  responses?: ILooseResponse[],
): { readonly one: ILooseCase; readonly spans: readonly (readonly ILooseFrame[])[]; readonly state: ILooseState } {
  const seconds: readonly number[] = listKnownSeconds(moving);
  const spans: ILooseFrame[][] = [];
  let drift: ILooseFlight["drift"] | undefined;
  const rules: ILooseRuleCache = { ratios: new Map(), unstated: new Map(), stated: new Map() };
  let one: ILooseCase = moving;
  let state: ILooseState = given;
  const known: ILooseKnown = { span: null, watch: null };
  const hasFresh: boolean = fresh.matters.size > 0 || fresh.groups.size > 0;
  let ended: boolean = false;
  let stays: boolean = rested;
  for (let number: number = 0; number + 1 < seconds.length; ++number) {
    const [start, end]: [number, number] = [
      seconds[number],
      seconds[number + 1],
    ];
    const opened: ILooseSevered | null = ended
      ? null
      : openLines(one, state, start);
    if (opened) ({ one, state } = opened);
    let span: ILooseSpan = prepareSpan(one, start, end, state, rules);
    // A request that goes on where nothing changes keeps everything, as one request would.
    if (!ended && (number > 0 ||
      begins ||
      (number === 0 && hasFresh) ||
      opened ||
      isKnownSecond(one, start))) {
      if (begins && number === 0 &&
        (one.matters.length > 0 || one.joints.length > 0 || one.holds.length > 0)) {
        // The holds have to know which turn they keep. What touches is read where everything then lies.
        const previous = state.swingErrors;
        state =
          layLengths(one, { ...state, bonds: turnMarks({ ...one, report: one.report.open() }, span, state, start, true).bonds }, start, budget);
        // Projection can replace a fresh state, including one recovered
        // after a conflict. Keep its refusal to infer a new error budget.
        if (previous && !state.swingErrors) state.swingErrors = previous;
      }
      const startFresh: ILooseFresh | undefined = number === 0
        ? fresh
        : undefined;
      const marks = turnMarks(
        one,
        span,
        state,
        start,
        begins && number === 0,
        startFresh,
      );
      // A law or a hold that begins makes the forces jump, so nothing before counts. A fluid
      // that begins to move along gets its momentum here and takes none from the body.
      const rigids: Float64Array = begins && number === 0
        ? state.rigids
        : keepTurning(one, state, start);
      const momenta: Float64Array = readMomenta(one.rigids, rigids, start);
      state =
        { ...state, ...marks, laps: turnLaps(one, span, state, start, begins && number === 0, startFresh?.matters), rigids, momenta, momentaBefore: momenta, step: 0, rest: state.places, rigidsRest: rigids, since: start };
    }

    const frames: ILooseFrame[] = [];
    let kept: ILooseFrame | null = null;
    let retarded = one.matters.some(({ declared }) => (declared.retardation ?? 0) > 0);
    const noReactionLoads: boolean =
      one.holds.length === 0 &&
      one.joints.length === 0 &&
      one.ties.length === 0 &&
      one.solids.length === 0 &&
      one.guides.length === 0;
    for (const [from, to] of listFrames(start, end)) {
      if (ended) {
        frames.push(standFrame(one, span, state, from, end));
        break;
      }
      // A known second or something that leads makes what was seen before count no longer.
      stays &&= number === 0 && isQuiet(one, from, to);
      // A retarded strain can keep growing long after a short rest window.
      const rests: boolean = !retarded &&
        (stays || watchRest(one, state, from).rests) &&
        span.shape === null &&
        (stays || isQuiet(one, from, to));
      if (rests && kept) {
        endFlight(from);
        const [still] = kept.states;
        if (isQuiet(one, from, end)) {
          frames.push({
            ...kept,
            start: from,
            end,
            states: [
              { ...still!, second: from },
              { ...still!, second: end },
            ],
            fault: null,
          });
          break;
        }
        frames.push({
          ...kept,
          start: from,
          end: to,
          states: [
            { ...still!, second: from },
            { ...still!, second: to },
          ],
          fault: null,
        });
        continue;
      }
      if (
        rests &&
        !kept &&
        !stays &&
        noReactionLoads &&
        isQuiet(one, from, end)
      ) {
        state = stopState(one, state, from);
        endFlight(from);
        frames.push(standFrame(one, span, state, from, end));
        break;
      }
      const own: Float64Array = state.lengths;
      const wide: Float64Array = fitReach(one, span, state, [from, to]);
      const laid: ILooseState = { ...state, lengths: wide };
      // Discard transported readings and manifolds at every possible split.
      // readMeetGaps separately retains exact distances for matching queries with both poses unchanged.
      span.searched?.clear();
      const read: ILooseFrame | null = (rests ? null : (rideFrame(one, span, laid, from, to, budget) ?? flyFrame(one, span, laid, from, to, budget, drift))) ??
        stepFrame(one, span, laid, from, to, false, budget, known, !rests, drift);
      if (!read) {
        ended = true;
        one.report.tell(
          "undecided",
          from,
          `at most ${one.props.most} operations`,
          `The operations were used up at second ${from}, and the next round alone lacks ${-budget.left}. Everything that is loose stands from there on.`,
          "Allow more of them, or ask for a shorter time.",
        );
        state = stopState(one, state, from);
        // The budget stop discarded velocity, so the scalar difference law
        // cannot be continued from this frozen pose on a subsequent request.
        if (state.swingErrors)
          state.swingErrors = new Map([...state.swingErrors.keys()].map((child) => [child, null] as const));
        frames.push(standFrame(one, span, state, from, to));
        continue;
      }
      // What was only seen while it was led to its rest must also bear the first picture and stay in it.
      if (
        stays &&
        (read.growth !== null ||
        read.steps.some(comesApart) ||
        measureApart(one, read.state, laid) > MOVES * one.distance)
      )
        stays = false;
      else if (rests && read.growth === null) {
        endFlight(from);
        // The step only tells what is borne. The places stay as they are.
        state = stopState(one, read.state.swingErrors ? { ...state, swingErrors: read.state.swingErrors } : state, from);
        const still = {
          ...sampleState(one, state, from, "right"),
          swings: new Float64Array(state.turns.length),
        };
        kept =
          { ...read, stopped: true, start: from, end: to, count: 1, states: [still, { ...still, second: to }], state };
        frames.push(kept);
        continue;
      }
      kept = null;
      if (read.flight) {
        const { flight, ...frame } = read;
        one.report.join(flight.report);
        drift = flight.drift;
        frames.push(frame);
      } else {
        if (responses && drift?.size && read.steps.length && !read.stopped) {
          // Retain the errors and contact laws without the flight readers
          // or the mutable solver buffers of every intervening span.
          const incoming = new Map<number, { readonly gap: IDrift }>();
          for (const [number, { gap }] of drift)
            if (gap.place !== 0 || gap.turn !== 0 || gap.speed !== 0 || gap.turning !== 0)
              incoming.set(number, { gap });
          if (incoming.size) {
            let independentMesh = !!span.meshes && !one.cords.length && !one.holds.length &&
              !one.guides.length && !span.pairs.some(({ solid }) => one.solids[solid].rigid >= 0);
            if (independentMesh && span.meshes)
              for (const { solid } of span.meshes.walls.values()) {
                one.work?.debit("operations");
                if (one.solids[solid].rigid >= 0) {
                  independentMesh = false;
                  break;
                }
              }
            responses.push({
              second: from, states: laid.rigids, span: { end: span.end, meets: span.meets }, drift: incoming,
              unloaded: from > span.start && !laid.spots.length,
              independentMesh,
            });
          }
          drift = undefined;
        } else endFlight(from);
        frames.push(read);
      }
      if (one.matters !== read.one.matters)
        retarded = read.one.matters.some(({ declared }) => (declared.retardation ?? 0) > 0);
      ({ one, span } = read);
      const { growth } = read;
      const [had, made]: readonly Float64Array[] = growth
        ? [own, wide].map((all) =>
            Float64Array.from(growth.pieces, (piece) => all[piece]),
          )
        : [own, wide];
      ({ state } = watchRest(one, { ...read.state, lengths: restoreLengths(read.state.lengths, had, made) }, to));
    }
    if (opened)
      frames[0] =
        { ...frames[0], growth: joinGrowth(opened.growth, frames[0].growth), cuts: [...opened.cuts, ...frames[0].cuts] };
    known.independent?.reduced?.release?.();
    span.release?.();
    spans.push(frames);
    state = { ...state, bases: endBase(one, state.bases, end) };
  }
  tellFaults(one, spans.flat());
  return { one, spans, state };

  /** A response or a prescribed rest can change the error in both speeds discontinuously. */
  function endFlight(second: number): void {
    if (!drift) return;
    for (const [number, { gap }] of drift) {
      if (gap.place === 0 && gap.turn === 0 && gap.speed === 0 && gap.turning === 0) continue;
      const { body, link } = one.rigids[number]!;
      if (!one.report.once(`flight-transition/${body}/${link}`)) continue;
      one.report.tell(
        "undecided",
        [body, link, second, gap.place, gap.turn, gap.speed, gap.turning],
        "a bound on the movement error through the change of motion",
        `For link ${link} of body ${body}, the error from free flight cannot be bounded through the change of motion at second ${second}.`,
        "Check how the incoming position and speed errors affect the next contact or constraint.",
        [],
        "warning",
      );
    }
    drift = undefined;
  }
}

/** Whether a hold, a joint, a tie or something that stuck let go in a step. */
function comesApart(
  { parted, dropped, snapped, loosened, unlapped, freed }: ILooseStep,
): boolean {
  return parted.length > 0 || dropped.length > 0 || snapped.length > 0 ||
    loosened.length > 0 || unlapped.length > 0 || freed.length > 0;
}
