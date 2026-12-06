import {
  AutoMovieEngineGravity,
  AutoMovieEnginePhysicalSimulation,
  AutoMovieEnginePhysicsCache,
  AutoMovieEngineKinematics,
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanSimulationWindow,
  IAutoMoviePerformanceMode,
  IAutoMovieMotionHumanPerformer,
  IAutoMoviePhysicalSimulationInput,
  IAutoMoviePhysicalSimulation,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { bindHumanSimulationGrips } from "./bindHumanSimulationGrips";
import { readHumanPerformanceInstant } from "../performance-layers/readHumanPerformanceInstant";
import type { IHumanSimulationMember } from "./IHumanSimulationMember";
import { placeHumanSimulationColliders } from "./placeHumanSimulationColliders";
import { placeHumanSimulationImpulses } from "./placeHumanSimulationImpulses";
import { prepareSites as prepareHumanSimulationImpulseSites } from "./place-human-simulation-impulses/prepareSites";
import { planHumanSimulationBody } from "./planHumanSimulationBody";
import { prepareHumanSimulationGripGroups } from "./prepareHumanSimulationGripGroups";
import { prepareReadHumanSimulatedPose } from "./prepareReadHumanSimulatedPose";
import { reachHumanSimulation } from "./reachHumanSimulation";
import { sampleHumanSimulationTargets } from "./sampleHumanSimulationTargets";
import type { IHumanSimulatedPerformer } from "./IHumanSimulatedPerformer";
import type { IHumanSimulationReading } from "./IHumanSimulationReading";
import type { IClock as IBindHumanSimulationGripsClock } from "./bind-human-simulation-grips/IClock";
import { HANDOFF as PLAN_HUMAN_SIMULATION_BODY_HANDOFF } from "./plan-human-simulation-body/HANDOFF";
import type { IGrip as IBindHumanSimulationGripsGrip } from "./bind-human-simulation-grips/IGrip";
import type { IBox as IReachHumanSimulationBox } from "./reach-human-simulation/IBox";
import type { IResult as IPlaceHumanSimulationCollidersResult } from "./place-human-simulation-colliders/IResult";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/**
   * Cached intervals per second: the 120 Hz the window issue fixes, five per 24
   * Hz film frame.
   */
const RATE: number = 120;

/**
   * The canonical frame's floor height, metres: every canonical body stands
   * with its lowest point at y = 0.
   */
const FLOOR: number = 0;

/** Admit a film window before sampling targets and preparing its physical solve. */
export async function bakeHumanSimulationWindow(
  performance: IAutoMovieMotionHumanPerformance.IView,
  state: IHumanPerformanceState,
  window: IAutoMovieMotionHumanSimulationWindow,
  mode: IAutoMoviePerformanceMode,
): Promise<IHumanSimulationReading> {
  const count: number = Math.round((window.end - window.start) * RATE);
  const duration: number = count / RATE;
  const windowEnd: number = window.start + duration;
  if (
    window.start < 0 ||
    count < 1 ||
    windowEnd > performance.end + 1e-9 ||
    duration * RATE !== count
  )
    throw refusal(
      "window",
      window,
      `a window must lie within the film's ${performance.end} s and last at least one ${RATE} Hz interval`,
    );
  const subjects: readonly string[] =
    window.subjects ??
    performance.performers.map(
      ({ subject }: IAutoMovieMotionHumanPerformer): string => subject,
    );
  function missingSubject(subject: string): AutoMovieMotionHumanRefusal {
    return refusal(
      "window.subjects",
      subject,
      `${subject} is not a simulated performer of the performance`,
    );
  }
  const performers: readonly IBoundPerformer[] = subjects.map(
    (subject: string): IBoundPerformer => {
      try {
        return { subject, displayed: performance.preparePerformer(subject) };
      } catch (error: unknown) {
        if (
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "participant" &&
          error.axis === "performer" &&
          error.value === subject
        )
          throw missingSubject(subject);
        throw error;
      }
    },
  );
  for (const subject of window.released ?? [])
    if (!subjects.includes(subject)) throw missingSubject(subject);
  if (mode.kind !== "kinematic" && state.groupContacts !== undefined)
    for (const [segment, span] of state.groupContacts)
      if (
        window.start <= span.end &&
        span.start <= windowEnd &&
        subjects.includes(segment.context.subject)
      )
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: "window",
          value: segment.context.subject,
          reason: "simulation would replace a certified group contact trajectory",
          fix: "place the physical bake outside the group contact span",
        });
  if (mode.kind !== "kinematic")
    for (const { prop: { subject, soft } } of state.props) {
      const handoff = soft !== undefined && !("lattice" in soft)
        ? soft.cuffHandoff
        : undefined;
      if (
        handoff?.motion === "constant-velocity" &&
        subjects.includes(handoff.wearer) &&
        windowEnd > readHumanPerformanceInstant(state, handoff.at)
      )
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: "window",
          value: handoff.wearer,
          reason: `simulation would replace the certified wearer trajectory carrying ${subject}`,
          fix: "place the physical bake before the cuff handoff or keep the receiver kinematic",
        });
    }
  const clock: IBindHumanSimulationGripsClock = {
    start: window.start,
    count,
    rate: RATE,
  };

  const {
    sites,
    demands,
  }: ReturnType<typeof prepareHumanSimulationImpulseSites> =
    prepareHumanSimulationImpulseSites(state.forces, performers, clock);
  const members: readonly IHumanSimulationMember[] = performers.map(
    (
      { subject, displayed }: IBoundPerformer,
      place: number,
    ): IHumanSimulationMember => ({
      subject,
      body: displayed.body,
      ...sampleHumanSimulationTargets(displayed, demands[place]!, clock),
    }),
  );
  const impulses: IAutoMoviePhysicalSimulationInput.IInput["impulses"] =
    placeHumanSimulationImpulses(sites, members);

  // A performer is released from its first impulse when the performance
  // lays it down inside the window (fall), or from the window's
  // start when the window releases it.
  const releases: readonly number[] = subjects.map(
    (subject: string): number => {
      if (window.released?.includes(subject) === true) return 1;
      if (
        !falls(
          performance.segments(subject),
          window.start,
          windowEnd,
        )
      )
        return count + 1;
      const first: number = Math.min(
        ...impulses
          .filter(
            (
              impulse: IAutoMoviePhysicalSimulationInput.IInput["impulses"][number],
            ): boolean => impulse.body === subject,
          )
          .map(
            (
              impulse: IAutoMoviePhysicalSimulationInput.IInput["impulses"][number],
            ): number => impulse.step,
          ),
      );
      return first === Infinity ? 1 : first;
    },
  );

  // Kinematic motion follows a window that ends before the film does, so
  // the solver hands every segment back over the last handoff interval.
  const last: boolean = windowEnd >= performance.end - 1e-9;
  const end: number = last
    ? count + 1
    : count + 1 - Math.ceil(PLAN_HUMAN_SIMULATION_BODY_HANDOFF * RATE);
  // Kinematic mode shows the authored motion, whose grips already close,
  // so it asks the solver for no binding fit.
  const grips: IBindHumanSimulationGripsGrip[] =
    mode.kind === "kinematic"
      ? []
      : bindHumanSimulationGrips(performance, members, clock);
  const groups: ReturnType<typeof prepareHumanSimulationGripGroups> =
    prepareHumanSimulationGripGroups(grips, releases, members);
  const humans: IAutoMoviePhysicalSimulationInput.IBody[] = members.map(
    (
      member: IHumanSimulationMember,
      place: number,
    ): IAutoMoviePhysicalSimulationInput.IBody =>
      planHumanSimulationBody({
        members,
        place,
        profile: member.profile,
        mode,
        targets: member.targets,
        impulses,
        grips,
        groups,
        releases,
        end,
      }),
  );

  const reach: IReachHumanSimulationBox = reachHumanSimulation(
    members,
    impulses,
    RATE,
    FLOOR,
  );
  const stature: number = Math.max(
    ...members.map(
      ({ body }: IHumanSimulationMember): number => body.measure.stature,
    ),
  );
  const solids: IPlaceHumanSimulationCollidersResult =
    placeHumanSimulationColliders(
      state,
      subjects,
      clock,
      reach,
      humans[0]!.profile.materials[0]!,
    );
  const input: IAutoMoviePhysicalSimulationInput.IInput = {
    duration,
    rate: RATE,
    gravity: { x: 0, y: -AutoMovieEngineGravity.STANDARD, z: 0 },
    floor: FLOOR,
    floorBounds: {
      min: { x: solids.box.minimum.x, z: solids.box.minimum.z },
      max: { x: solids.box.maximum.x, z: solids.box.maximum.z },
      // The floor's solid depth only keeps a shape from tunnelling
      // through it; a stature is deeper than any body reaches in a step.
      thickness: stature,
    },
    bodies: [...humans, ...solids.bodies],
    impulses,
    checkpointEvery: count,
    yieldEvery: count,
    maximumSteps: count,
    maximumSegments: [...humans, ...solids.bodies].reduce(
      (sum: number, body: IAutoMoviePhysicalSimulationInput.IBody): number =>
        sum + body.profile.segments.length,
      0,
    ),
  };
  const simulation: IAutoMoviePhysicalSimulation =
    await AutoMovieEnginePhysicalSimulation.compute(input);
  const cache = simulation.cache;
  const native = cache instanceof AutoMovieEnginePhysicsCache ? cache : null;
  return {
    record: {
      window: structuredClone(window),
      mode: structuredClone(mode),
      simulation,
    },
    owned:
      native === null
        ? (subject, bone) => (t) => cache.ownershipAt(subject, bone, t)
        : native.prepareCompletedOwnership(),
    end: windowEnd,
    last,
    performers: members.map(
      ({ subject, body, profile }: IHumanSimulationMember): IHumanSimulatedPerformer => {
        return {
          subject,
          profile,
          read: prepareReadHumanSimulatedPose(
            body,
            AutoMovieEngineKinematics.preparePoseJointCodec({
              skeleton: body.skeleton,
              jointAxes: AutoMovieEngineHumanoidJointAxes,
              restFrames: AutoMovieEngineHumanoidRestFrame,
            }),
            profile,
          ),
          frame:
            native === null
              ? (t: number) => cache.at(t).bodies[subject]!
              : native.prepareCompletedBodyAt(subject),
        };
      },
    ),
  };
}

/** A simulation subject and its bound displayed bone reader. */
interface IBoundPerformer {
  subject: string;
  displayed: IAutoMovieMotionHumanPerformance.IDisplayedPerformer;
}

/**
   * A refusal of a window's term.
   */
function refusal(
  axis: string,
  value: unknown,
  reason: string,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value,
    feasible: null,
    reason,
    fix: "give a window inside the film over the performance's own performers",
  });
}

/**
   * Whether a placed action lays the body down inside the span: a lying contact
   * opens there.
   */
function falls(
  segments: readonly IAutoMovieMotionHumanSegment[],
  start: number,
  end: number,
): boolean {
  return segments.some((segment: IAutoMovieMotionHumanSegment): boolean =>
    segment.motion.contacts.some(
      (
        contact: IAutoMovieMotionHumanSegment["motion"]["contacts"][number],
      ): boolean => {
        const opens: number =
          segment.offset + contact.start * segment.motion.end;
        return (
          contact.kind === "lie" &&
          segment.entryTime <= opens &&
          opens <= segment.end &&
          start <= opens &&
          opens < end
        );
      },
    ),
  );
}
