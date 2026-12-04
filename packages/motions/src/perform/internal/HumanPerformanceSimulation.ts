import {
  AutoMovieEngineGravity,
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEnginePhysicalSimulation,
  AutoMovieEnginePhysicsCache,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanSimulation,
  IAutoMovieMotionHumanSimulationWindow,
  IAutoMoviePerformanceMode,
  IAutoMoviePhysicalOwnershipEvent,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalSegmentState,
  IAutoMoviePhysicalSimulation,
  IAutoMoviePhysicalSimulationInput,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanPerformanceLayers } from "./HumanPerformanceLayers";
import type { IHumanSimulationMember } from "./IHumanSimulationMember";
import { bindHumanSimulationGrips } from "./bindHumanSimulationGrips";
import { placeHumanSimulationColliders } from "./placeHumanSimulationColliders";
import { placeHumanSimulationImpulses } from "./placeHumanSimulationImpulses";
import { planHumanSimulationBody } from "./planHumanSimulationBody";
import { prepareReadHumanSimulatedPose } from "./prepareReadHumanSimulatedPose";
import { reachHumanSimulation } from "./reachHumanSimulation";
import { sampleHumanSimulationTargets } from "./sampleHumanSimulationTargets";

/*
 * The simulated tier: a window of a performance baked once through the engine's
 * solver at a fixed step and read back by time.
 *
 * `bake` builds the engine's input from the placed performance: each simulated
 * performer's profile and its displayed world bones sampled at `RATE`, the
 * performance's impulses at their steps, the grips between simulated performers
 * as collider bindings, the scene's solids within reach as kinematic bodies,
 * and the floor at the canonical frame's y = 0 with bounds that hold every
 * body's reach (`planHumanSimulationBody` says which parts the solver owns and
 * when). `pose` reads a performer inside the window: the bones the solver owns
 * at the instant come from the cache and every other bone is the performance's
 * own (`readHumanSimulatedPose`). The solve is a pure function of its sampled
 * input, which the engine hashes into the cache's identity, so two bakes of one
 * window agree bit for bit.
 */
export namespace HumanPerformanceSimulation {
  /*
   * Cached intervals per second: the 120 Hz the window issue fixes, five per 24
   * Hz film frame.
   */
  export const RATE: number = 120;
  /*
   * The canonical frame's floor height, metres: every canonical body stands
   * with its lowest point at y = 0.
   */
  export const FLOOR: number = 0;

  /*
   * A baked window as a performance reads it.
   */
  export interface IReading {
    /*
     * The engine's record of the window.
     */
    record: IAutoMovieMotionHumanSimulation;

    /** Prepared segment history over the baked cache. */
    owned: (
      subject: string,
      bone: string,
    ) => (t: number) => IAutoMoviePhysicalOwnershipEvent["kind"];

    /*
     * Where the window ends, film seconds, on the grid.
     */
    end: number;

    /*
     * Whether it runs to the film's end, whose last second it then shows.
     */
    last: boolean;

    /*
     * Each simulated performer's pose reader.
     */
    performers: readonly IPerformer[];
  }

  /*
   * A simulated performer as a reading needs it.
   */
  export interface IPerformer {
    /*
     * The performer's subject id.
     */
    subject: string;

    /*
     * The profile the window solved: the body's, its hands with their fingers,
     * its toes and its neck with the head welded into the segments above them
     * (`weldHumanSimulationProfile`).
     */
    profile: IAutoMoviePhysicalProfile;

    /*
     * The pose of a solved frame laid over a kinematic one.
     */
    read: ReturnType<typeof prepareReadHumanSimulatedPose>;

    /* Read this member's baked frames. */
    frame: Frame;
  }

  /*
   * Bake a window.
   * Parameter performance: The performance read for its displayed bones and placed
   * actions; its own earlier windows included.
   * Parameter state: The resolved performance, for its forces, props and obstacles.
   * Parameter window: The window.
   * Parameter mode: The physical policy of every simulated body.
   * Returns: The reading.
   * When the window lies outside the film, is shorter
   * than one interval, or names a performer the performance does not have.
   */
  export async function bake(
    performance: IAutoMovieMotionHumanPerformance.IView,
    state: IAutoMovieMotionHumanPerformanceState,
    window: IAutoMovieMotionHumanSimulationWindow,
    mode: IAutoMoviePerformanceMode,
  ): Promise<IReading> {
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
          windowEnd > HumanPerformanceLayers.instant(state, handoff.at)
        )
          throw new AutoMovieMotionHumanRefusal({
            kind: "affordance",
            axis: "window",
            value: handoff.wearer,
            reason: `simulation would replace the certified wearer trajectory carrying ${subject}`,
            fix: "place the physical bake before the cuff handoff or keep the receiver kinematic",
          });
      }
    const clock: bindHumanSimulationGrips.IClock = {
      start: window.start,
      count,
      rate: RATE,
    };

    // Each performer's displayed bones at each step, read once, with the
    // profile they are solved with and the targets in it.
    const members: readonly IHumanSimulationMember[] = performers.map(
      ({ subject, displayed }: IBoundPerformer): IHumanSimulationMember => {
        const body: IAutoMovieMotionHumanBody = displayed.body;
        const bonesAt: (t: number) => IAutoMovieResolvedBones =
          displayed.prepareBones();
        const bones: readonly IAutoMovieResolvedBones[] = Array.from(
          { length: count + 1 },
          (_: unknown, step: number): IAutoMovieResolvedBones =>
            bonesAt(window.start + step / RATE),
        );
        return {
          subject,
          body,
          bones,
          ...sampleHumanSimulationTargets(body, bones),
        };
      },
    );
    const impulses: IAutoMoviePhysicalSimulationInput.IInput["impulses"] =
      placeHumanSimulationImpulses(state.forces, members, clock);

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
      : count + 1 - Math.ceil(planHumanSimulationBody.HANDOFF * RATE);
    // Kinematic mode shows the authored motion, whose grips already close,
    // so it asks the solver for no binding fit.
    const grips: bindHumanSimulationGrips.IGrip[] =
      mode.kind === "kinematic"
        ? []
        : bindHumanSimulationGrips(performance, members, clock);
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
          releases,
          end,
        }),
    );

    const reach: reachHumanSimulation.IBox = reachHumanSimulation(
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
    const solids: placeHumanSimulationColliders.IResult =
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
        ({ subject, body, profile }: IHumanSimulationMember): IPerformer => {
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

  /*
   * Whether a reading shows a performer at a film second.
   * Parameter reading: The baked window.
   * Parameter member: The resolved performer, if the window solves them.
   * Returns: The reader: true inside the window for a simulated performer.
   */
  export function prepareCovers(
    reading: IReading,
    member: IPerformer | undefined,
  ): (t: number) => boolean {
    if (member === undefined) return (): boolean => false;
    const { end, last }: IReading = reading;
    const start: number = reading.record.window.start;
    return last
      ? (t: number): boolean => start <= t
      : (t: number): boolean => start <= t && t < end;
  }

  /*
   * A simulated performer in a reading's list; none for any other.
   */
  export function performer(
    reading: IReading,
    subject: string,
  ): IPerformer | undefined {
    return reading.performers.find(
      (each: IPerformer): boolean => each.subject === subject,
    );
  }

  /*
   * A performer's displayed pose inside a baked window.
   * Parameter reading: The baked window.
   * Parameter member: The performer simulated by the window.
   * Returns: The reader at a film second inside the window, with the pose the
   * performance shows there without it: the solver's bones where it owns them,
   * the kinematic pose's elsewhere.
   */
  export function preparePose(
    reading: IReading,
    { subject, profile, read, frame }: IPerformer,
  ): (t: number, kinematic: IAutoMoviePose) => IAutoMoviePose {
    const cache: IAutoMovieMotionHumanSimulation["simulation"]["cache"] =
      reading.record.simulation.cache;
    const ownership = profile.segments.map(
      ({ bone }: IAutoMoviePhysicalSegment) => reading.owned(subject, bone),
    );
    const start: number = reading.record.window.start;
    return (t: number, kinematic: IAutoMoviePose): IAutoMoviePose => {
      const time: number = Math.min(cache.end, Math.max(0, t - start));
      const owned: readonly boolean[] = ownership.map(
        (read): boolean => read(time) !== "authored",
      );
      return owned.every((own: boolean): boolean => !own)
        ? kinematic
        : read(kinematic, frame(time), owned);
    };
  }

  /* A simulated performer's segments at a local second of the window. */
  type Frame = (t: number) => Record<string, IAutoMoviePhysicalSegmentState>;

  /** A simulation subject and its bound displayed bone reader. */
  interface IBoundPerformer {
    subject: string;
    displayed: IAutoMovieMotionHumanPerformance.IDisplayedPerformer;
  }

  /*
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

  /*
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
}
