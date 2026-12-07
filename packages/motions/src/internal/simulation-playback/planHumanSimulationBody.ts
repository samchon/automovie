import { AutoMovieEngineRomTolerance } from "@automovie/engine";
import type {
  IAutoMoviePhysicalContactBinding,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalSimulationInput,
} from "@automovie/interface";

import type { IGrip as IBindHumanSimulationGripsGrip } from "./bind-human-simulation-grips/IGrip";
import { CONTACT_TOLERANCE as PLAN_HUMAN_SIMULATION_BODY_CONTACT_TOLERANCE } from "./plan-human-simulation-body/CONTACT_TOLERANCE";
import { HANDOFF as PLAN_HUMAN_SIMULATION_BODY_HANDOFF } from "./plan-human-simulation-body/HANDOFF";
import type { IBound } from "./plan-human-simulation-body/IBound";
import type { IImpulse as IPlanHumanSimulationBodyImpulse } from "./plan-human-simulation-body/IImpulse";
import type { IProps as IPlanHumanSimulationBodyProps } from "./plan-human-simulation-body/IProps";
import type { ISpan as IPlanHumanSimulationBodySpan } from "./plan-human-simulation-body/ISpan";
import type { IStruck } from "./plan-human-simulation-body/IStruck";
import { ITERATIONS as IPlanHumanSimulationBodyTERATIONS } from "./plan-human-simulation-body/ITERATIONS";
import { prepareClosure } from "./plan-human-simulation-body/prepareClosure";

/**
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
  props: IPlanHumanSimulationBodyProps,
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
      (grip: IBindHumanSimulationGripsGrip): boolean =>
        grip.gripper === props.place,
    )
    .map((grip: IBindHumanSimulationGripsGrip): IBound => {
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
      (impulse: IPlanHumanSimulationBodyImpulse): boolean =>
        impulse.body === subject,
    )
    .map(
      ({ step, bone }: IPlanHumanSimulationBodyImpulse): IStruck => ({
        step,
        place: place(bone),
      }),
    );
  const release: number = props.releases[props.place]!;

  // Whether a grip binds at a step: inside its span, its partner not yet
  // released.
  function binds({ grip, release: freed }: IBound, step: number): boolean {
    return grip.start <= step && step < grip.end && step < freed;
  }

  // The steps where the struck set or the bindings can change, each the first
  // step of a span.
  const cuts: number[] = [
      1,
      ...struck.map(({ step }: IStruck): number => Math.max(1, step)),
      ...own.flatMap(({ grip, release: freed }: IBound): number[] => [
        Math.max(1, grip.start),
        grip.end,
        freed,
      ]),
  ]
    .sort((a: number, b: number): number => a - b)
    .filter(
      (step: number, i: number, all: readonly number[]): boolean =>
        i === 0 || step !== all[i - 1],
    );
  const spans: IPlanHumanSimulationBodySpan[] = cuts.map(
    (first: number): IPlanHumanSimulationBodySpan => {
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
            iterations: IPlanHumanSimulationBodyTERATIONS,
            tolerance: PLAN_HUMAN_SIMULATION_BODY_CONTACT_TOLERANCE,
          }),
        ),
      };
    },
  );
  const still: string[] = closure([]);
  const targets: IAutoMoviePhysicalSimulationInput.ITarget[] = [];

  // The span a step lies in: the last whose first step is at or before it.
  let span: number = 0;
  for (const [step, segments] of props.targets.entries()) {
    if (step === 0 || step >= props.end) {
      targets.push({ strength: 1, segments, dynamicSegments: still });
      continue;
    }
    if (step >= release) {
      targets.push({ strength: 0, segments });
      continue;
    }
    while (span + 1 < spans.length && spans[span + 1]!.first <= step) span++;
    const at: IPlanHumanSimulationBodySpan = spans[span]!;
    const group: string | undefined = props.groups(step)[props.place];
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
    handoffDuration: PLAN_HUMAN_SIMULATION_BODY_HANDOFF,
    handoffLimits: {
      maximumLinearError: PLAN_HUMAN_SIMULATION_BODY_CONTACT_TOLERANCE,
      maximumJointViolation: (AutoMovieEngineRomTolerance * Math.PI) / 180,
    },
    rootStiffness: 0,
    rootDamping: 0,
    maximumRootForce: 0,
    complianceDuration: 0,
    complianceStrength: 1,
    compensateGravity: true,
  };
}
