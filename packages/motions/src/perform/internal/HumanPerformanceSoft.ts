import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPerformanceSoft,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSustainedForce,
  IAutoMovieSoftAnchor,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { collectHumanGrips } from "./collectHumanGrips";
import {
  findHumanProp,
} from "../../internal/action-placement";
import { refuseRigidHumanPerformanceProp as refuseRigid } from "./refuseRigidHumanPerformanceProp";
import { uniqueHumanPerformanceSoftHands as hands } from "./uniqueHumanPerformanceSoftHands";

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
