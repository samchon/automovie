import {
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
  IAutoMovieSoftBodyDomain,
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
 * as `HumanPerformanceRead.grips` lists them) binds the particle nearest the
 * hand's grip socket when the grip closes, read from the solve as it stands
 * then, to that socket for the window, and releases it after, so the particle
 * falls with the velocity the hand gave it. While it holds, a grip's particle is
 * a root of the domain's declared tethers (the span cord declares them), so the
 * cloth next to the hand cannot stretch past its rest. On a cord attached at
 * both ends to
 * a model span, only the interior particles are available to the grip. Two
 * hands on one particle (a handover's shared window) bind it to the hand that
 * closed last, as a rigid prop rides the last grip. A grip with a choice of
 * particles reads the endpoint of a provisional solve. A two-link model cord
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
    domain: IAutoMovieSoftBodyDomain,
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
   * Returns: At film seconds, clamped to the performance, world metres, row-major
   * `[x, y, z, ...]`.
   * When the prop is not soft or its span exceeds its
   * domain's step budget.
   */
  export function prepareAt(
    state: IAutoMovieMotionHumanPerformanceState,
    subject: string,
  ): (t: number) => number[] {
    const { steps, dt }: IAutoMovieMotionHumanPerformanceSoft.ISolved =
      HumanPerformanceSoft(state, subject);
    const last: number = steps.length - 1;
    return (t: number): number[] => {
      const place: number = Math.max(0, Math.min(last, t / dt));
      const k: number = Math.min(last, Math.floor(place));
      const u: number = place - k;
      const a: Float64Array = steps[k]!;
      const b: Float64Array = steps[Math.min(last, k + 1)]!;
      return Array.from(a, (v: number, i: number): number =>
        u === 0 ? v : v + (b[i]! - v) * u,
      );
    };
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

  // Each grip binds the particle nearest the hand's socket as it closes,
  // read from the solve as it stands then.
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

  // The displayed bones of every person the domain or a grip names, read
  // before the solves (`HumanPerformanceSoftBoundary.prepareBones`).
  const bones: HumanPerformanceSoftBoundary.BoneReader =
    HumanPerformanceSoftBoundary.prepareBones(state, seed, windows, count, dt);
  const socketOf: ReturnType<typeof HumanPerformanceSoftBoundary.prepareGripSockets> =
    HumanPerformanceSoftBoundary.prepareGripSockets(state, bones, windows);
  const replay: ReturnType<typeof prepareReplay> = prepareReplay(
    state,
    seed,
    bones,
    dt,
    spans,
  );
  const first: number = span === undefined ? 0 : 1;
  const oneCandidate: boolean = seed.rest.length / 3 - 2 * first === 1;
  const grips: HumanPerformanceSoftBoundary.IGripAnchor[] = [];
  for (const window of windows) {
    const place: (step: number) => IAutoMovieVector3 = socketOf(
      window.subject,
      window.side,
    );
    let particle: number = first;
    if (!oneCandidate) {
      const k: number = Math.min(count, Math.round(window.start / dt));
      particle = nearest(replayPositions(replay(grips, k), k), place(k), first);
    }
    grips.push({
      particle,
      person: window.subject,
      side: window.side,
      start: window.start,
      end: window.end,
      place,
    });
  }
  return { dt, ...recordReplay(replay(grips, count), grips, dt) };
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
  positions: readonly number[],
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

/*
 * Prepare the boundary of a soft prop's replay with the given grips.
 */
function prepareReplay(
  state: IAutoMovieMotionHumanPerformanceState,
  seed: IAutoMovieSoftBodyDomain,
  bones: HumanPerformanceSoftBoundary.BoneReader,
  dt: number,
  spans: ReturnType<typeof HumanPerformanceSoftBoundary.seed>["spans"],
): (
  grips: readonly HumanPerformanceSoftBoundary.IGripAnchor[],
  upto: number,
) => IReplay {
  return (
    grips: readonly HumanPerformanceSoftBoundary.IGripAnchor[],
    upto: number,
  ): IReplay => {
    const particles: ReadonlySet<number> = new Set(
      grips.map(
        (grip: HumanPerformanceSoftBoundary.IGripAnchor): number =>
          grip.particle,
      ),
    );
    const gripped: readonly number[] = Array.from(particles);
    const anchored: IAutoMovieSoftBodyDomain = {
      ...seed,
      anchors: [
        ...seed.anchors.filter(
          (anchor: IAutoMovieSoftAnchor): boolean =>
            !particles.has(anchor.particle),
        ),
        ...gripped.map(
          (particle: number): IAutoMovieSoftAnchor => ({
            id: `${HumanPerformanceSoftBoundary.GRIP}${particle}`,
            particle,
            position: null,
            binding: {
              kind: "node",
              node: `${HumanPerformanceSoftBoundary.GRIP}${particle}`,
              offset: { x: 0, y: 0, z: 0 },
            },
          }),
        ),
      ],
    };
    const boundary: ReturnType<typeof prepareHumanPerformanceSoftBoundary> =
      prepareHumanPerformanceSoftBoundary(
        state,
        anchored,
        grips,
        gripped,
        bones,
      );
    return {
      domain: anchored,
      boundaries: Array.from(
        { length: upto + 1 },
        (_: unknown, k: number): IAutoMovieSoftBodyBoundarySample =>
          boundary(k, k * dt, spans?.[k]),
      ),
    };
  };
}

/*
 * A replay's complete fixed-step boundary.
 */
interface IReplay {
  domain: IAutoMovieSoftBodyDomain;
  boundaries: readonly IAutoMovieSoftBodyBoundarySample[];
}

/*
 * Read the provisional positions at a grip's closing step.
 */
function replayPositions(
  { domain, boundaries }: IReplay,
  step: number,
): number[] {
  if (step === 0)
    return HumanPerformanceSoftBoundary.rest(domain, boundaries[0]!);
  return AutoMovieEngineSoftBody.prepareSimulateSoftBodyWithBoundaries(domain)(
    step,
    boundaries,
  ).positions;
}

/*
 * Record the positions and hand loads of the settled replay.
 */
function recordReplay(
  { domain, boundaries }: IReplay,
  grips: readonly HumanPerformanceSoftBoundary.IGripAnchor[],
  dt: number,
): ISimulated {
  // A hand may bear several particles. The domain's own hand anchors that a
  // grip did not replace are held throughout.
  const held: readonly IAutoMovieMotionHumanPerformanceSoft.IHandAnchor[] =
    HumanPerformanceSoft.held(domain);
  const bearing: readonly IAutoMovieMotionHumanPerformanceSoft.IHand[] =
    hands([...grips, ...held]);
  const own: readonly IBearing[] = bearing.map(
    ({ person, side }: IAutoMovieMotionHumanPerformanceSoft.IHand): IBearing => ({
      grips: grips
        .filter(
          (grip: HumanPerformanceSoftBoundary.IGripAnchor): boolean =>
            grip.person === person && grip.side === side,
        )
        .map(
          (grip: HumanPerformanceSoftBoundary.IGripAnchor): IBearingGrip => ({
            particle: grip.particle,
            holds: prepareHolds(grips, grip),
          }),
        ),
      held: held
        .filter(
          (anchor: IAutoMovieMotionHumanPerformanceSoft.IHandAnchor): boolean =>
            anchor.person === person && anchor.side === side,
        )
        .map(
          ({ particle }: IAutoMovieMotionHumanPerformanceSoft.IHandAnchor): number =>
            particle,
        ),
    }),
  );
  const steps: Float64Array[] = [
    new Float64Array(HumanPerformanceSoftBoundary.rest(domain, boundaries[0]!)),
  ];
  const loads: (IAutoMovieVector3 | undefined)[][] = [[]];
  const observer: IAutoMovieSoftBodyObserver = {
    step: (
      index: number,
      positions: Float64Array<ArrayBufferLike>,
      _velocities: Float64Array<ArrayBufferLike>,
      borne: readonly (IAutoMovieVector3 | undefined)[],
    ): void => {
      steps.push(new Float64Array(positions));
      const t: number = index * dt;
      loads.push(
        own.map((hand: IBearing): IAutoMovieVector3 | undefined =>
          [
            ...hand.grips
              .filter(({ holds }: IBearingGrip): boolean => holds(t))
              .map(({ particle }: IBearingGrip): number => particle),
            ...hand.held,
          ]
            .map(
              (particle: number): IAutoMovieVector3 | undefined =>
                borne[particle],
            )
            .reduce(
              (
                sum: IAutoMovieVector3 | undefined,
                f: IAutoMovieVector3 | undefined,
              ): IAutoMovieVector3 | undefined =>
                sum === undefined || f === undefined
                  ? (f ?? sum)
                  : AutoMovieEngineVector3.add(sum, f),
              undefined,
            ),
        ),
      );
    },
  };
  if (boundaries.length > 1)
    AutoMovieEngineSoftBody.prepareSimulateSoftBodyWithBoundaries(domain)(
      boundaries.length - 1,
      boundaries,
      observer,
    );
  return { hands: bearing, steps, loads };
}

/*
 * Whether a grip is the one that holds its particle at a film second.
 */
function prepareHolds(
  grips: readonly HumanPerformanceSoftBoundary.IGripAnchor[],
  grip: HumanPerformanceSoftBoundary.IGripAnchor,
): (t: number) => boolean {
  const owner: ReturnType<typeof HumanPerformanceSoftBoundary.prepareOwner> =
    HumanPerformanceSoftBoundary.prepareOwner(grips, grip.particle);
  return (t: number): boolean =>
    t >= grip.start && t < grip.end && owner(t) === grip;
}

/*
 * What one hand bears.
 */
interface IBearing {
  /* Its grips. */
  grips: readonly IBearingGrip[];

  /* The particles the domain anchors to it. */
  held: readonly number[];
}

/*
 * One grip of a hand.
 */
interface IBearingGrip {
  /* Its particle. */
  particle: number;

  /* Whether it holds it at a film second. */
  holds: (t: number) => boolean;
}
