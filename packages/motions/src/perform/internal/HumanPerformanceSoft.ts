import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineSoftBody,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPerformanceSoft,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSustainedForce,
  IAutoMovieSoftAnchor,
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieSoftBodyObserver,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { collectHumanGrips } from "./collectHumanGrips";
import {
  HumanPerformanceSoftBoundary,
  prepareHumanPerformanceSoftBoundary,
} from "./HumanPerformanceSoftBoundary";
import { HumanPerformanceSoftBudget } from "./HumanPerformanceSoftBudget";
import { findHumanProp } from "./findHumanProp";
import { prepareHumanPerformanceCuffHandoff } from "./prepareHumanPerformanceCuffHandoff";
import { prepareHumanPerformanceSoftRims } from "./prepareHumanPerformanceSoftRims";

/*
 * Read the whole solve the performance prepared for a soft prop.
 * Parameter state: The performance.
 * Parameter subject: The soft prop.
 * Returns: The solve.
 * When the performance has no soft prop with this id.
 * When a declared domain reaches a reader before preparation.
 */
export function HumanPerformanceSoft(
  state: IAutoMovieMotionHumanPerformanceState,
  subject: string,
): IAutoMovieMotionHumanPerformanceSoft.ISolved {
  const found: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
    findHumanProp(state, subject);
  if (found?.soft !== undefined) return found.soft;
  if (found?.prop.soft === undefined) throw refuseRigid(state, subject);
  throw new Error(`Soft prop ${subject} has not been prepared`);
}

/*
 * A performance's soft props: each solved once from the displayed poses of the
 * people who hold it or whose bodies it lies on, at its domain's own fixed
 * step, and read by film seconds.
 *
 * The pass runs after every action is placed. For each step k of the domain's
 * `fixedStepSeconds` from film second 0 to the performance's end, it reads the
 * displayed bones at second k dt and builds that step's boundary: the world
 * point of every moving anchor (an `actor-bone` binding on its person's bone, a
 * `node` binding on a rigid prop of that subject) and the world segment of
 * every body capsule. A hand's grip on the prop (any grip window or hold on it,
 * as `HumanPerformanceRead.grips` lists them) binds a material particle to
 * the grip socket for the window. An unnamed grip picks the nearest particle
 * from the solved prefix when it closes. The particle is released after, so it
 * falls with the velocity the hand gave it. While it holds, a grip's particle is
 * a root of the domain's declared tethers (the span cord declares them), so the
 * cloth next to the hand cannot stretch past its rest. On a cord attached at
 * both ends to
 * a model span, only the interior particles are available to the grip. Two
 * hands on one particle (a handover's shared window) bind it to the hand that
 * closed last, as a rigid prop rides the last grip. A grip with a choice of
 * particles reads the endpoint of a provisional solve, shared by closes at the
 * same rounded step while its boundary is unchanged. A two-link model cord
 * has one interior particle, known before integration. The engine records the
 * full trajectory and loads once, after all grips are bound.
 *
 * A read at a film second interpolates linearly between the two steps around
 * it, so a seek costs no solve and two frame rates read the same state at a
 * shared second. The coupling is one-way: the cloth never moves the body
 * (tension enters the hand as a load through `load`, read from the compliant
 * solver's multipliers).
 */
export namespace HumanPerformanceSoft {
  /*
   * The particles a soft domain anchors to a hand bone (`actor-bone` on
   * `leftHand` or `rightHand`): a lanyard or a cord the hand holds from the
   * start, whose pull is that hand's load as a grip's is.
   * Parameter domain: The domain, with any grips' anchors already swapped in.
   * Returns: The hand anchors, in the domain's order.
   */
  export function held(
    domain: IAutoMovieMotionHumanProp.ISoftDomain,
  ): IAutoMovieMotionHumanPerformanceSoft.IHandAnchor[] {
    return domain.anchors.flatMap(
      (
        a: IAutoMovieSoftAnchor,
      ): IAutoMovieMotionHumanPerformanceSoft.IHandAnchor[] =>
        a.binding?.kind === "actor-bone" &&
        (a.binding.bone === "leftHand" || a.binding.bone === "rightHand")
          ? [
              {
                particle: a.particle,
                person: a.binding.actor,
                side: a.binding.bone === "leftHand" ? "left" : "right",
              },
            ]
          : [],
    );
  }

  /*
   * A soft prop's particle positions at a film second.
   * Parameter state: The performance.
   * Parameter subject: The soft prop.
   * Returns: At film seconds, clamped to the performance, world metres in
   * lattice or physical particle order.
   * When the prop is not soft or its span exceeds its
   * domain's step budget.
   */
  export function prepareAt(
    state: IAutoMovieMotionHumanPerformanceState,
    subject: string,
  ): (t: number) => number[] {
    return prepareSample(
      HumanPerformanceSoft(state, subject),
      (a, b, share): number[] =>
        Array.from(a, (value: number, index: number): number =>
          coordinate(value, b[index]!, share),
        ),
    );
  }

  /** Bind one opening's material vertices to the recorded soft trajectory. */
  export function prepareRim(
    state: IAutoMovieMotionHumanPerformanceState,
    subject: string,
    name: string,
  ): (t: number) => IAutoMovieVector3[] {
    const solved: IAutoMovieMotionHumanPerformanceSoft.ISolved =
      HumanPerformanceSoft(state, subject);
    const rim: readonly number[] | undefined = solved.rims?.get(name);
    if (rim === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "rim",
        value: name,
        feasible: {
          kind: "alternatives",
          values: Array.from(solved.rims?.keys() ?? []),
        },
        reason: `the prop ${subject} has no prepared rim named ${name}`,
        fix: "name an opening on the indexed cloth",
      });
    return prepareSample(solved, (a, b, share): IAutoMovieVector3[] =>
      rim.map((particle: number): IAutoMovieVector3 => {
        const index: number = particle * 3;
        return {
          x: coordinate(a[index]!, b[index]!, share),
          y: coordinate(a[index + 1]!, b[index + 1]!, share),
          z: coordinate(a[index + 2]!, b[index + 2]!, share),
        };
      }),
    );
  }

  /*
   * The force a soft prop pulls a gripping hand with at a film second: the
   * step's anchor force from the compliant solver, the step before the second's
   * (a force is held over its step, not interpolated).
   * Parameter state: The performance.
   * Parameter subject: The soft prop.
   * Parameter person: The gripping person.
   * Parameter side: The hand.
   * Returns: At film seconds, newtons, world frame; zero when the hand does not
   * hold it or the domain declares no compliance.
   */
  export function prepareLoad(
    state: IAutoMovieMotionHumanPerformanceState,
    subject: string,
    person: string,
    side: AutoMovieHumanSide,
  ): (t: number) => IAutoMovieVector3 {
    const { loads, dt, hands: bearing }: IAutoMovieMotionHumanPerformanceSoft.ISolved =
      HumanPerformanceSoft(state, subject);
    const hand: number = bearing.findIndex(
      (each: IAutoMovieMotionHumanPerformanceSoft.IHand): boolean =>
        each.person === person && each.side === side,
    );
    return (t: number): IAutoMovieVector3 =>
      loads[Math.max(0, Math.min(loads.length - 1, Math.floor(t / dt)))]?.[
        hand
      ] ?? { x: 0, y: 0, z: 0 };
  }

  /*
   * Every soft prop's pull on the hands that grip it, as sustained forces for
   * the display-time load and balance: one record per grip window on a soft
   * prop, on the gripping person's palm of that side, over the window, and one
   * per hand the domain itself anchors to (`held`), over the whole performance,
   * its force the compliant solver's anchor force at the step before each
   * second (`prepareLoad`). The coupling is one-way per solve: the cloth is solved
   * from the displayed body, and the body's lean is then read from these
   * forces, never fed back into the solve or into a law's plan.
   * Parameter state: The performance.
   * Returns: The forces, in prop and grip order.
   */
  export function sustained(
    state: IAutoMovieMotionHumanPerformanceState,
  ): IAutoMovieMotionHumanSustainedForce[] {
    const out: IAutoMovieMotionHumanSustainedForce[] = [];
    for (const { prop, grips } of state.props) {
      if (prop.soft === undefined) continue;
      // A hand the domain itself anchors to bears the prop over the whole
      // performance; its record reads every particle that hand bears, so a
      // grip of the same hand adds no record of its own.
      const subject: string = prop.subject;
      const anchored: readonly IAutoMovieMotionHumanPerformanceSoft.IHand[] =
        hands(HumanPerformanceSoft.held(prop.soft));
      for (const h of anchored)
        out.push({
          kind: "sustained",
          subject: h.person,
          at: {
            type: "region",
            region: h.side === "left" ? "palmLeft" : "palmRight",
          },
          start: 0,
          end: state.end,
          force: {
            type: "rule",
            read: HumanPerformanceSoft.prepareLoad(
              state,
              subject,
              h.person,
              h.side,
            ),
          },
        });
      for (const g of grips ?? collectHumanGrips(state, subject, prop)) {
        if (
          g.bone !== undefined ||
          anchored.some(
            (h: IAutoMovieMotionHumanPerformanceSoft.IHand): boolean =>
              h.person === g.subject && h.side === g.side,
          )
        )
          continue;
        out.push({
          kind: "sustained",
          subject: g.subject,
          at: {
            type: "region",
            region: g.side === "left" ? "palmLeft" : "palmRight",
          },
          start: g.start,
          end: g.end,
          force: {
            type: "rule",
            read: HumanPerformanceSoft.prepareLoad(
              state,
              subject,
              g.subject,
              g.side,
            ),
          },
        });
      }
    }
    return out;
  }
}

/** Sample a prepared soft trajectory without rebuilding its boundaries. */
function prepareSample<Result>(
  { steps, dt }: IAutoMovieMotionHumanPerformanceSoft.ISolved,
  read: (first: Float64Array, next: Float64Array, share: number) => Result,
): (t: number) => Result {
  const last: number = steps.length - 1;
  return (t: number): Result => {
    const place: number = Math.max(0, Math.min(last, t / dt));
    const step: number = Math.floor(place);
    return read(steps[step]!, steps[Math.min(last, step + 1)]!, place - step);
  };
}

function coordinate(first: number, next: number, share: number): number {
  return share === 0 ? first : first + (next - first) * share;
}

/*
 * The hands of a list of holds, each once, in the order of their first ones.
 */
function hands(
  holds: readonly IAutoMovieMotionHumanPerformanceSoft.IHand[],
): readonly IAutoMovieMotionHumanPerformanceSoft.IHand[] {
  return holds.filter(
    (
      { person, side }: IAutoMovieMotionHumanPerformanceSoft.IHand,
      i: number,
    ): boolean =>
      holds.findIndex(
        (other: IAutoMovieMotionHumanPerformanceSoft.IHand): boolean =>
          other.person === person && other.side === side,
      ) === i,
  );
}

/*
 * Report the available soft props for one that declares none.
 */
function refuseRigid(
  state: IAutoMovieMotionHumanPerformanceState,
  subject: string,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: "prop",
    value: subject,
    feasible: {
      kind: "alternatives",
      values: state.props
        .filter(({ prop }): boolean => prop.soft !== undefined)
        .map(({ prop }): string => prop.subject),
    },
    reason: `the prop ${subject} has no soft domain`,
    fix: "read a prop that declares `soft`",
  });
}

/*
 * Solve a soft prop over the placed performance: what the performance prepares
 * once every action, stop and flight is resolved.
 * Parameter state: The performance.
 * Parameter props: The soft prop.
 * Returns: The solve.
 * When the prop is not soft.
 */
export function solveHumanPerformanceSoft(
  state: IAutoMovieMotionHumanPerformanceState,
  { prop, grips: prepared }: IAutoMovieMotionHumanPerformanceState.IPropState,
): IAutoMovieMotionHumanPerformanceSoft.ISolved {
  const { subject, soft: domain, softSpan: span }: IAutoMovieMotionHumanProp =
    prop;
  if (domain === undefined) throw refuseRigid(state, subject);
  const dt: number = domain.solver.fixedStepDuration;
  const count: number = HumanPerformanceSoftBudget(
    subject,
    domain,
    state.end,
  );
  const { seed, spans }: ReturnType<typeof HumanPerformanceSoftBoundary.seed> =
    HumanPerformanceSoftBoundary.seed(state, domain, span, count);
  const rims: ReturnType<typeof prepareHumanPerformanceSoftRims> =
    prepareHumanPerformanceSoftRims(seed);

  // Keep the authored order and bind each closure against its solved prefix.
  const windows: readonly IAutoMovieMotionHumanPerformanceState.IGrip[] = (
    prepared ?? collectHumanGrips(state, subject, prop)
  )
    .filter(
      (g: IAutoMovieMotionHumanPerformanceState.IGrip): boolean =>
        g.bone === undefined,
    )
    .map(
      (
        g: IAutoMovieMotionHumanPerformanceState.IGrip,
      ): IAutoMovieMotionHumanPerformanceState.IGrip => ({
        ...g,
        start: Math.max(0, g.start),
        end: Math.min(state.end, g.end),
      }),
    )
    .filter(
      (g: IAutoMovieMotionHumanPerformanceState.IGrip): boolean =>
        g.end >= g.start,
    );
  const handoff: ReturnType<typeof prepareHumanPerformanceCuffHandoff> | undefined =
    "lattice" in seed || seed.cuffHandoff === undefined
      ? undefined
      : prepareHumanPerformanceCuffHandoff(state, subject, seed, seed.cuffHandoff, rims, windows);

  // The displayed bones of every person the domain or a grip names, read
  // before integrating (`HumanPerformanceSoftBoundary.prepareBones`).
  const bones: HumanPerformanceSoftBoundary.BoneReader =
    HumanPerformanceSoftBoundary.prepareBones(state, seed, windows, count, dt);
  const socketOf: ReturnType<typeof HumanPerformanceSoftBoundary.prepareGripSockets> =
    HumanPerformanceSoftBoundary.prepareGripSockets(state, bones, windows);
  const settlement: ISoftSettlement = prepareSettlement(
    state,
    seed,
    bones,
    dt,
    spans,
    windows,
    handoff,
  );
  const first: number = span === undefined ? 0 : 1;
  const particles: number = seed.rest.length / 3;
  const oneCandidate: boolean = particles - 2 * first === 1;
  let reserved: ReadonlySet<number> | undefined;
  for (const window of windows) {
    const place: (step: number) => IAutoMovieVector3 = socketOf(
      window.subject,
      window.side,
    );
    const k: number = Math.min(count, Math.round(window.start / dt));
    const chosen: number | undefined = window.materialParticle;
    if (chosen !== undefined) {
      reserved ??= new Set(
        seed.anchors.map(({ particle }: IAutoMovieSoftAnchor): number => particle),
      );
      admitMaterialParticle(chosen, particles, first, reserved);
      admitMaterialContact(chosen, settlement.at(k), place(k));
    }
    const particle: number = chosen ?? (
      oneCandidate ? first : nearest(settlement.at(k), place(k), first)
    );
    settlement.hold({
      particle,
      person: window.subject,
      side: window.side,
      start: window.start,
      end: window.end,
      place,
    });
  }
  return {
    dt,
    ...settlement.finish(count),
    ...(rims === undefined ? {} : { rims }),
  };
}

/** Keep explicit grips off domain anchors and model cord ends. */
function admitMaterialParticle(
  particle: number,
  count: number,
  first: number,
  reserved: ReadonlySet<number>,
): void {
  if (
    !Number.isInteger(particle) ||
    particle < first ||
    particle >= count - first ||
    reserved.has(particle)
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "particle",
      value: particle,
      reason: "the particle is outside the soft domain or reserved for an authored attachment",
      fix: "select a free material particle instead of a fixed anchor or cord endpoint",
    });
}

/** Verify an explicit material grip at its native closure observation. */
function admitMaterialContact(
  particle: number,
  positions: Float64Array,
  hand: IAutoMovieVector3,
): void {
  const index: number = particle * 3;
  const gap: number = Math.hypot(
    positions[index]! - hand.x,
    positions[index + 1]! - hand.y,
    positions[index + 2]! - hand.z,
  );
  if (gap > AutoMovieEngineFilmTolerance.SITE)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "particle",
      value: gap,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: AutoMovieEngineFilmTolerance.SITE,
        unit: "m",
      },
      reason: `material particle ${particle} is out of contact with the hand at closure`,
      fix: "bring the displayed grip socket to the selected particle before closing",
    });
}

/*
 * What a simulation gives: the hands that bear the prop, and the positions and
 * the loads by step.
 */
type ISimulated = Pick<
  IAutoMovieMotionHumanPerformanceSoft.ISolved,
  "hands" | "steps" | "loads"
>;

/*
 * The particle nearest a hand's socket. A double-ended model cord keeps both
 * attachments when a hand holds it.
 */
function nearest(
  positions: Float64Array,
  socket: IAutoMovieVector3,
  first: number,
): number {
  const end: number = positions.length / 3 - first;
  let found: number = first;
  let best: number = Infinity;
  for (let p: number = first; p < end; ++p) {
    const d: number = Math.hypot(
      positions[p * 3]! - socket.x,
      positions[p * 3 + 1]! - socket.y,
      positions[p * 3 + 2]! - socket.z,
    );
    if (d < best) {
      best = d;
      found = p;
    }
  }
  return found;
}

/* Bind each grip against the settled prefix that precedes its close. */
function prepareSettlement(
  state: IAutoMovieMotionHumanPerformanceState,
  seed: IAutoMovieMotionHumanProp.ISoftDomain,
  bones: HumanPerformanceSoftBoundary.BoneReader,
  dt: number,
  spans: ReturnType<typeof HumanPerformanceSoftBoundary.seed>["spans"],
  windows: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
  handoff: ReturnType<typeof prepareHumanPerformanceCuffHandoff> | undefined,
): ISoftSettlement {
  const prepareBoundary: ReturnType<typeof prepareHumanPerformanceSoftBoundary> =
    prepareHumanPerformanceSoftBoundary(state, seed, bones, dt, spans, handoff);
  const grips: HumanPerformanceSoftBoundary.IGripAnchor[] = [];
  const gripped: Set<number> = new Set();
  const possible: readonly IAutoMovieMotionHumanPerformanceSoft.IHand[] = hands([
    ...windows.map(
      ({ subject, side }): IAutoMovieMotionHumanPerformanceSoft.IHand => ({
        person: subject,
        side,
      }),
    ),
    ...HumanPerformanceSoft.held(seed),
  ]);
  const handSlots: Record<AutoMovieHumanSide, Map<string, number>> = {
    left: new Map(),
    right: new Map(),
  };
  for (const [index, { person, side }] of possible.entries())
    handSlots[side].set(person, index);
  const authored: ReadonlySet<number> = new Set(
    seed.anchors.map(({ particle }: IAutoMovieSoftAnchor): number => particle),
  );
  let domain: IAutoMovieMotionHumanProp.ISoftDomain = seed;
  let held: readonly IAutoMovieMotionHumanPerformanceSoft.IHandAnchor[] =
    HumanPerformanceSoft.held(domain);
  let begin:
    | ReturnType<typeof AutoMovieEngineSoftBody.prepareStepSoftBodyWithBoundaries>
    | undefined;
  let run: AutoMovieEngineSoftBody.ISoftBodyBoundaryIntegration | undefined;
  let initial: IAutoMovieSoftBodyBoundarySample | undefined;
  const steps: Float64Array[] = [];
  const loads: (IAutoMovieVector3 | undefined)[][] = [[]];

  function restart(): void {
    run = undefined;
    initial = undefined;
    steps.length = 0;
    loads.length = 1;
  }

  function advance(target: number, keepPrevious: boolean): void {
    if (target < steps.length - 1) restart();
    if (target < steps.length) return;
    const boundary: ReturnType<typeof prepareBoundary> =
      prepareBoundary(domain.anchors);
    if (initial === undefined) {
      initial = boundary(
        0,
        HumanPerformanceSoftBoundary.selectOwners(grips, 0),
      );
      steps.push(
        new Float64Array(HumanPerformanceSoftBoundary.rest(domain, initial)),
      );
    }
    if (target === 0) return;
    run ??= (begin ??= AutoMovieEngineSoftBody.prepareStepSoftBodyWithBoundaries(
      domain,
    ))(initial);
    let active: readonly HumanPerformanceSoftBoundary.IGripAnchor[] = [];
    const observer: IAutoMovieSoftBodyObserver = {
      step: (
        index: number,
        positions: Float64Array<ArrayBufferLike>,
        _velocities: Float64Array<ArrayBufferLike>,
        borne: readonly (IAutoMovieVector3 | undefined)[],
      ): void => {
        steps.push(new Float64Array(positions));
        const row: (IAutoMovieVector3 | undefined)[] = new Array<
          IAutoMovieVector3 | undefined
        >(possible.length).fill(undefined);
        for (const { particle, person, side } of [...active, ...held]) {
          if (handoff !== undefined && index >= handoff.step && handoff.targets.has(particle))
            continue;
          const force: IAutoMovieVector3 | undefined = borne[particle];
          if (force === undefined) continue;
          const slot: number = handSlots[side].get(person)!;
          const before: IAutoMovieVector3 | undefined = row[slot];
          row[slot] =
            before === undefined ? force : AutoMovieEngineVector3.add(before, force);
        }
        loads.push(row);
      },
    };
    while (run.step < target) {
      const next: number = run.step + 1;
      active = HumanPerformanceSoftBoundary.selectOwners(grips, next * dt);
      run.advance(
        boundary(next, active),
        observer,
        keepPrevious && next === target,
      );
    }
  }

  return {
    at: (step: number): Float64Array => {
      advance(step, true);
      return steps[step]!;
    },
    hold: (grip: HumanPerformanceSoftBoundary.IGripAnchor): void => {
      const particle: number = grip.particle;
      const replacing: boolean = authored.has(particle) && !gripped.has(particle);
      gripped.add(particle);
      grips.push(grip);
      if (replacing) {
        // A replaced authored anchor changes the rest and every prior boundary.
        domain = {
          ...domain,
          anchors: domain.anchors.filter(
            (anchor: IAutoMovieSoftAnchor): boolean => anchor.particle !== particle,
          ),
        };
        held = HumanPerformanceSoft.held(domain);
        begin = undefined;
        restart();
        return;
      }
      const time: number = (steps.length - 1) * dt;
      if (grip.start <= time && time < grip.end) {
        if (run === undefined) restart();
        else {
          // Rounding can put a close at an already observed step. Re-solve
          // that step with the new owner before the next observation.
          run.rewind();
          steps.pop();
          loads.pop();
        }
      }
    },
    finish: (step: number): ISimulated => {
      advance(step, false);
      const bearing: readonly IAutoMovieMotionHumanPerformanceSoft.IHand[] = hands([
        ...grips,
        ...held,
      ]);
      const indices: number[] = bearing.map(
        ({ person, side }): number => handSlots[side].get(person)!,
      );
      for (let k: number = 1; k < loads.length; ++k) {
        const before: (IAutoMovieVector3 | undefined)[] = loads[k]!;
        loads[k] = indices.map(
          (index: number): IAutoMovieVector3 | undefined => before[index],
        );
      }
      return { hands: bearing, steps, loads };
    },
  };
}

/* An integration and the grip observations that can revise its last step. */
interface ISoftSettlement {
  at(step: number): Float64Array;
  hold(grip: HumanPerformanceSoftBoundary.IGripAnchor): void;
  finish(step: number): ISimulated;
}
