import {
  AutoMovieEngineRomTolerance,
  AutoMovieEngineText,
} from "@automovie/engine";
import type {
  IAutoMoviePerformanceMode,
  IAutoMoviePhysicalContactBinding,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanSimulationMember } from "./IHumanSimulationMember";
import type { bindHumanSimulationGrips } from "./bindHumanSimulationGrips";
import { prepareCoupleHumanSimulationGrips } from "./coupleHumanSimulationGrips";

/*
 * One performer of a simulated window as a body of the engine's input: its
 * sampled poses as targets, and at each step which of its segments the solver
 * owns and how strongly they track.
 *
 * The root stays authored throughout: the kinematic laws own where the body
 * stands, steps and balances. A segment becomes physical only where something
 * physical reaches it: from the step an impulse lands on it, its subtree tracks
 * its sampled poses with the profile's bounded joint motors until the window
 * hands back; while it grips a simulated partner, the gripping arm's chain and
 * the hand's carrier track the grip as the solver's collider binding, fitted
 * together with the partner's when both grip each other (a coupled group). A
 * performer the window releases (a fall, or `released`) is wholly physical with
 * its tracking withdrawn from its release step, a passive body under gravity,
 * contact and its joints' limits. Gravity on a tracked subtree is compensated,
 * as the muscles hold a limb's own weight, so tracking error is the response to
 * what struck it, not sag. When the window hands back, every segment returns to
 * authored motion over the last `handoff` seconds through the engine's
 * continuous return.
 *
 * The struck set and the bindings change only at an impulse, a grip's first and
 * past-last steps and a partner's release, so the window is cut at those steps
 * once, and each span's physical subtree and bindings are built once and shared
 * by its steps.
 * Parameter props: The performer, its solved profile and samples, the mode and the
 * window's schedule.
 * Returns: The engine body.
 */
export function planHumanSimulationBody(
  props: planHumanSimulationBody.IProps,
): IAutoMoviePhysicalSimulationInput.IBody {
  const profile: IAutoMoviePhysicalProfile = props.profile;
  const subject: string = props.members[props.place]!.subject;
  const closure: (places: readonly number[]) => string[] =
    prepareClosure(profile);

  // The place of the segment a bone names.
  function place(bone: string): number {
    return profile.segments.findIndex(
      (segment: IAutoMoviePhysicalSegment): boolean => segment.bone === bone,
    );
  }
  const own: readonly IBound[] = props.grips
    .filter(
      (grip: bindHumanSimulationGrips.IGrip): boolean =>
        grip.gripper === props.place,
    )
    .map((grip: bindHumanSimulationGrips.IGrip): IBound => {
      const partner: string = props.members[grip.gripped]!.subject;
      return {
        grip,
        release: props.releases[grip.gripped]!,
        partner,
        id: `grip-${grip.side}-${partner}`,
        places: grip.chain.map(place),
      };
    });
  const struck: readonly IStruck[] = props.impulses
    .filter(
      (impulse: planHumanSimulationBody.IImpulse): boolean =>
        impulse.body === subject,
    )
    .map(
      ({ step, bone }: planHumanSimulationBody.IImpulse): IStruck => ({
        step,
        place: place(bone),
      }),
    );
  const release: number = props.releases[props.place]!;

  // Whether a grip binds at a step: inside its span, its partner not yet
  // released.
  function binds({ grip, release: freed }: IBound, step: number): boolean {
    return grip.start <= step && step <= grip.end && step < freed;
  }

  // The steps where the struck set or the bindings can change, each the first
  // step of a span.
  const cuts: number[] = [
      1,
      ...struck.map(({ step }: IStruck): number => Math.max(1, step)),
      ...own.flatMap(({ grip, release: freed }: IBound): number[] => [
        Math.max(1, grip.start),
        grip.end + 1,
        freed,
      ]),
  ]
    .sort((a: number, b: number): number => a - b)
    .filter(
      (step: number, i: number, all: readonly number[]): boolean =>
        i === 0 || step !== all[i - 1],
    );
  const spans: planHumanSimulationBody.ISpan[] = cuts.map(
    (first: number): planHumanSimulationBody.ISpan => {
      const bound: readonly IBound[] = own.filter((each: IBound): boolean =>
        binds(each, first),
      );
      return {
        first,
        dynamicSegments: closure([
          ...struck
            .filter(({ step }: IStruck): boolean => step <= first)
            .map((impulse: IStruck): number => impulse.place),
          ...bound.flatMap(({ places }: IBound): readonly number[] => places),
        ]),
        bindings: bound.map(
          ({ grip, partner, id }: IBound): IAutoMoviePhysicalContactBinding => ({
            id,
            kind: "contact",
            chain: [...grip.chain],
            source: { ...grip.source },
            target: { body: partner, ...grip.target },
            weight: 1,
            compression: 0,
            iterations: planHumanSimulationBody.ITERATIONS,
            tolerance: planHumanSimulationBody.CONTACT_TOLERANCE,
          }),
        ),
      };
    },
  );
  const still: string[] = closure([]);
  const couple: ReturnType<typeof prepareCoupleHumanSimulationGrips> =
    prepareCoupleHumanSimulationGrips(
      props.grips,
      props.releases,
      props.members,
      props.place,
    );
  const targets: IAutoMoviePhysicalSimulationInput.ITarget[] = [];

  // The span a step lies in: the last whose first step is at or before it.
  let span: number = 0;
  for (const [step, segments] of props.targets.entries()) {
    if (step === 0 || step > props.end) {
      targets.push({ strength: 1, segments, dynamicSegments: still });
      continue;
    }
    if (step >= release) {
      targets.push({ strength: 0, segments });
      continue;
    }
    while (span + 1 < spans.length && spans[span + 1]!.first <= step) span++;
    const at: planHumanSimulationBody.ISpan = spans[span]!;
    const group: string | undefined = couple(step);
    targets.push({
      strength: 1,
      segments,
      dynamicSegments: at.dynamicSegments,
      ...(at.bindings.length === 0 ? {} : { bindings: at.bindings }),
      ...(group === undefined ? {} : { coupledGroup: group }),
    });
  }
  return {
    id: subject,
    profile,
    mode: props.mode,
    targets,
    handoffSeconds: planHumanSimulationBody.HANDOFF,
    handoffLimits: {
      maximumLinearError: planHumanSimulationBody.CONTACT_TOLERANCE,
      maximumJointViolation: (AutoMovieEngineRomTolerance * Math.PI) / 180,
    },
    rootStiffness: 0,
    rootDamping: 0,
    maximumRootForce: 0,
    complianceSeconds: 0,
    complianceStrength: 1,
    compensateGravity: true,
  };
}

/*
 * The subtrees below a set of segments, the root excepted, in code-unit order
 * of their bones.
 */
function prepareClosure(
  profile: IAutoMoviePhysicalProfile,
): (places: readonly number[]) => string[] {
  function place(bone: string): number {
    return profile.segments.findIndex(
      (segment: IAutoMoviePhysicalSegment): boolean => segment.bone === bone,
    );
  }
  const below: number[][] = profile.segments.map((): number[] => []);
  const jointed: boolean[] = profile.segments.map((): boolean => false);
  for (const { parent, child } of profile.joints) {
    const under: number = place(child);
    below[place(parent)]!.push(under);
    jointed[under] = true;
  }
  const root: number = jointed.indexOf(false);
  const ordered: readonly IOrdered[] = profile.segments
    .map(
      ({ bone }: IAutoMoviePhysicalSegment, i: number): IOrdered => ({
        bone,
        place: i,
      }),
    )
    .sort((a: IOrdered, b: IOrdered): number =>
      AutoMovieEngineText.compareCodeUnits(a.bone, b.bone),
    );
  return (places: readonly number[]): string[] => {
    const found: boolean[] = [];
    const visited: number[] = places.filter((i: number): boolean => i !== root);
    for (const i of visited) {
      if (found[i] === true) continue;
      found[i] = true;
      visited.push(...below[i]!);
    }
    return ordered
      .filter((segment: IOrdered): boolean => found[segment.place] === true)
      .map(({ bone }: IOrdered): string => bone);
  };
}

/*
 * A segment among its profile's in code-unit order.
 */
interface IOrdered {
  /* Its bone. */
  bone: string;

  /* Its place in the profile. */
  place: number;
}

/*
 * A grip the performer holds.
 */
interface IBound {
  /* The grip. */
  grip: bindHumanSimulationGrips.IGrip;

  /* The step its receiver is released at. */
  release: number;

  /* Its receiver. */
  partner: string;

  /* Its binding's id. */
  id: string;

  /* Its chain's segments by their places. */
  places: readonly number[];
}

/*
 * An impulse on the performer.
 */
interface IStruck {
  /* Its step. */
  step: number;

  /* The struck segment's place. */
  place: number;
}

/*
 * Companion types and constants of planHumanSimulationBody.
 */
export namespace planHumanSimulationBody {
  /*
   * Seconds a physical subtree takes to return to authored motion: the engine's
   * documented default
   * (`IAutoMoviePhysicalSimulationInput.IBody.handoffSeconds`).
   */
  export const HANDOFF: number = 0.2;

  /*
   * The engine's default native contact tolerance, metres
   * (`IAutoMoviePhysicalSimulationInput.IInput.contactTolerance`), the residual
   * a binding fit may stop at.
   */
  export const CONTACT_TOLERANCE: number = 0.0001;

  /*
   * Bounded geometric updates per binding fit: the engine's admitted maximum
   * (`IAutoMoviePhysicalContactBinding.iterations`).
   */
  export const ITERATIONS: number = 32;

  /*
   * An impulse already placed on the window's grid.
   */
  export interface IImpulse {
    /*
     * The step whose opening boundary it lands on, 1 to the window's interval
     * count.
     */
    step: number;

    /*
     * The struck performer.
     */
    body: string;

    /*
     * The struck profile segment.
     */
    bone: string;
  }

  /*
   * The steps from one cut to the next, over which the solver owns the same
   * segments under the same bindings.
   */
  export interface ISpan {
    /*
     * The span's first step.
     */
    first: number;

    /*
     * The segments the solver owns, in code-unit order.
     */
    dynamicSegments: string[];

    /*
     * The grips bound over the span.
     */
    bindings: IAutoMoviePhysicalContactBinding[];
  }

  /*
   * What one performer's body is planned from.
   */
  export interface IProps {
    /*
     * The simulated performers, in the window's order.
     */
    members: readonly Pick<IHumanSimulationMember, "subject">[];

    /*
     * The performer's place among them.
     */
    place: number;

    /*
     * The profile the window solves for the performer, welded as
     * `weldHumanSimulationProfile` welds it.
     */
    profile: IAutoMoviePhysicalProfile;

    /*
     * The window's mode.
     */
    mode: IAutoMoviePerformanceMode;

    /*
     * The sampled world segment poses, steps 0 to the interval count.
     */
    targets: readonly Record<string, IAutoMovieRigidTransform>[];

    /*
     * Every impulse of the window.
     */
    impulses: readonly IImpulse[];

    /*
     * Every grip of the window.
     */
    grips: readonly bindHumanSimulationGrips.IGrip[];

    /*
     * Each simulated performer's release step, in the window's order; past the
     * interval count for one never released.
     */
    releases: readonly number[];

    /*
     * The last step the solver may own a segment; later steps hand back.
     */
    end: number;
  }
}
