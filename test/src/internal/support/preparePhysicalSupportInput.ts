import type { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryPhysics } from "@automovie/geometry";
import type {
  IAutoMovieCompilerInspection,
  IAutoMovieConstraintValidation,
  IAutoMovieFitHumanPhysicalStandingPose,
  IAutoMovieHumanInput,
  IAutoMoviePerformanceReader,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
} from "@automovie/motions";

import { PhysicalSupportFixtures } from "../engine/PhysicalSupportFixtures";
import { motionHumanFrame } from "../motions/motionHumanFrame";
import type { ISupportSubject } from "./ISupportSubject";
import { createPhysicalBalanceInput } from "./createPhysicalBalanceInput";
import { readBodyCentre } from "./readBodyCentre";
import { readJointGaps } from "./readJointGaps";
import { tracePhysicalSupportOnset } from "./tracePhysicalSupportOnset";

/** The pose a body starts in: its public stand, or the neutral pose of its profile. */
type Stance = "stand" | "neutral";

/** Independent world-space readings of the authored or fitted physical targets. */
interface IPhysicalPoseObservation {
  /** Exact world transform of the physical root. */
  root: IAutoMovieRigidTransform;
  /** Whole-body mass center, recomputed from the supplied targets. */
  center: IAutoMovieVector3;
  /** Greatest paired joint anchor gap in metres, with its joint identity. */
  anchor: { joint: string; error: number };
  /** Greatest native angular excess in radians, with its joint and coordinate. */
  rom: { joint: string; axis: "x" | "y" | "z"; violation: number };
  /** Signed minimum height of each supporting collider over the floor, in metres per shape. */
  carrierGaps: Record<string, Record<string, number>>;
}

/**
 * Prepare the same bounded controller for each body and starting pose.
 *
 * @param push The speed a push gives the whole body, as a share of
 *   `sqrt(g h)` for a centre of mass at the height `h`. The capture point then
 *   moves by that many times `h`, whatever the body weighs.
 * @param stand The public stand to start from. Without it the body starts in its
 *   neutral pose, set down on the floor.
 */
export function preparePhysicalSupportInput(
  subject: ISupportSubject,
  duration: number,
  push: number,
  stand?: preparePhysicalSupportInput.IStand,
): preparePhysicalSupportInput.IResult {
  const { profile, supports } = subject;
  const body: IAutoMoviePhysicalSimulationInput.IBody =
    PhysicalSupportFixtures.body(profile, duration, supports);
  const initial: IAutoMoviePhysicalSimulationInput.ITarget = body.targets[0]!;
  let floorOffset: number = 0;
  if (stand !== undefined) {
    if (stand.profile !== profile)
      throw new Error("The settled public Stand belongs to another physical profile");
    if (!stand.projected)
      throw new Error(
        `Stand preflight failed: ${JSON.stringify(stand.observation)}`,
      );
    for (const target of body.targets)
      target.segments = structuredClone(stand.projected);
  } else {
    floorOffset = Math.min(
      ...body.balance!.pattern.limbs.map((limb): number =>
        tracePhysicalSupportOnset.patchHeight(profile, limb, initial.segments),
      ),
    );
    for (const target of body.targets)
      for (const pose of Object.values(target.segments))
        pose.position.y -= floorOffset;
  }

  const rootBone: string = findRoot(profile);
  const center: IAutoMovieVector3 = readBodyCentre(
    profile,
    initial.segments,
  ).position;
  const impulse: number = push * profile.mass * Math.sqrt(9.81 * center.y);
  const input: IAutoMoviePhysicalSimulationInput.IInput =
    createPhysicalBalanceInput(profile, impulse, duration, body);
  if (impulse === 0) {
    input.impulses.length = 0;
  } else {
    const perturbation: IAutoMoviePhysicalSimulationInput.IInput["impulses"][number] =
      input.impulses[0]!;
    perturbation.bone = rootBone;
    perturbation.point = center;
  }
  return {
    input,
    body,
    floorOffset,
    start: {
      stance: stand === undefined ? "neutral" : "stand",
      rootBone,
      root: initial.segments[rootBone]!,
      center,
      stand: stand?.observation,
    },
  };
}

/**
 * Read the source pose through the public Motions performer before native
 * integration.
 */
export namespace preparePhysicalSupportInput {
  /** Public Stand observation and successful physical handoff, when admitted. */
  export interface IStand {
    /**
     * Canonical profile owned by the public performer and borrowed by
     * simulation.
     */
    profile: IAutoMoviePhysicalProfile;
    /**
     * Strict physical targets in world metres. Target arrays clone them when
     * present.
     */
    projected?: Record<string, IAutoMovieRigidTransform>;
    /**
     * Public clinical result and independently measured source and strict
     * target poses.
     */
    observation: {
      /** Film second after the public settled event. */
      seconds: number;
      /** Film second of the actual authored settled event. */
      settled: number;
      /** Source film duration in seconds. */
      duration: number;
      /** Ordinary clinical schema and motion limits of the public pose. */
      clinical: IAutoMovieConstraintValidation;
      /**
       * Physical measurements before the handoff, including any native
       * disagreement.
       */
      authored: IPhysicalPoseObservation;
      /**
       * Independent measurements of the projected pose, when the fitter
       * returned one.
       */
      strictPhysical?: IPhysicalPoseObservation;
      /** Final fit residual in metres, when the handoff reached the solver. */
      residual?: number;
      /** Structured standing-fit findings, in producer order. */
      findings?: readonly IAutoMovieFitHumanPhysicalStandingPose.IError[];
      /** Reason no pose was admitted to native qualification. */
      rejection?: string;
    };
  }

  /** Fixed-step native input and its independent, world-space initial reference. */
  export interface IResult {
    /** Fresh simulation input using the admitted fixed-step fixture. */
    input: IAutoMoviePhysicalSimulationInput.IInput;
    /** Subject within that input. */
    body: IAutoMoviePhysicalSimulationInput.IBody;
    /** Subtracted minimum support height in metres, zero for the public Stand. */
    floorOffset: number;
    /**
     * Initial position from which drift, loads and the explicit impulse are
     * evaluated.
     */
    start: {
      /** Actual fixture or authored pose producer. */
      stance: Stance;
      /** Root identified from the profile's joint graph. */
      rootBone: string;
      /** Root transform from the supplied pose, before native integration. */
      root: IAutoMovieRigidTransform;
      /** Whole-body mass center in metres at the supplied pose. */
      center: IAutoMovieVector3;
      /** Observations of the public stand, when the body starts from it. */
      stand?: IStand["observation"];
    };
  }

  /**
   * Fit a settled public Stand using the Human provider.
   *
   * Read halfway between the settled event and the film end. Use the displayed
   * bone frames as projection targets and keep both pose observations.
   */
  export function stand(
    compiler: AutoMovieCompiler,
    human: IAutoMovieHumanInput,
    { profile, supports }: ISupportSubject,
  ): IStand {
    const { location } = human;
    const humanoid = compiler.model.product(human, { type: "humanoid" });
    if (!humanoid.success) throw new Error(JSON.stringify(humanoid.errors));
    if (!humanoid.value.skeleton)
      throw new Error("Stand requires an articulated skeleton");
    const prepared: ReturnType<typeof compiler.motion.author.prepare> =
      compiler.motion.author.prepare({
        type: "performance",
        id: "physical-support-geometry",
        location,
        performers: [{
          id: profile.id,
          location,
          seed: "physical-support-geometry",
          source: {
            type: "spawn",
            subject: human,
            frame: {
              position: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
          profile: { proficiency: { type: "level", level: "trained" } },
          actions: AutoMovieMotionHumanChain.subject(profile.id).play({
            id: "stand", location,
            ...AutoMovieMotionHumanEveryday.stand({ hold: 1, sway: 0 }),
          }).actions,
        }],
      }, {
        keypoints: [profile.id],
      });
    if (!prepared.success) throw new Error(JSON.stringify(prepared.errors));
    const film: IAutoMoviePerformanceReader = prepared.value;
    const settled: number | undefined = film.events.find(
      (event) => event.performer === profile.id && event.name === "settled",
    )?.filmSecond;
    if (settled === undefined) throw new Error("Public Stand never settled");
    const seconds: number = settled + (film.interval.end - settled) / 2;
    if (!(seconds > settled && seconds < film.interval.end))
      throw new Error("Public Stand has no post-settle interval");
    const sample: ReturnType<typeof film.read> = film.read({
      filmSecond: seconds,
    });
    if (!sample.success) throw new Error(JSON.stringify(sample.errors));
    const actor: IAutoMoviePerformanceReader.ISubject = sample.value.performers[0]!;
    if (!actor.motion)
      throw new Error("Public Stand is missing its articulated pose");
    if (!actor.bones)
      throw new Error("Public Stand is missing its displayed bones");
    motionHumanFrame(actor.bones, `${profile.id} at ${seconds} s`);
    const poses: Record<string, IAutoMovieRigidTransform> = {};
    for (const bone of actor.bones)
      if (bone)
        poses[bone.bone] =
          { position: bone.worldPosition, rotation: bone.worldRotation };
    for (const segment of profile.segments)
      if (!poses[segment.bone])
        throw new Error(`Public Stand is missing ${segment.bone}`);
    const observation: IStand["observation"] = {
      seconds,
      settled,
      duration: film.interval.end,
      clinical: compiler.motion.audit.validatePose(
        actor.motion.pose,
        humanoid.value.skeleton,
      ),
      authored: observePhysicalPose(
        compiler.motion.audit.inspection,
        profile,
        supports,
        poses,
      ),
    };
    const fit: ReturnType<typeof compiler.motion.author.fitStanding> =
      compiler.motion.author.fitStanding({
        profile,
        targets: poses,
        floor: 0,
        iterations: 32,
        tolerance: 0.000025,
      });
    const { residual, targets }: IAutoMovieFitHumanPhysicalStandingPose.IValue = fit.value;
    if (residual !== null) observation.residual = residual;
    if (!fit.success) {
      observation.findings = fit.errors;
      observation.rejection = fit.errors.map(({ reason }) => reason).join("\n");
      return { profile, observation };
    }
    if (targets === null) {
      observation.rejection = "Standing fit returned no motor targets";
      return { profile, observation };
    }
    const strict: IPhysicalPoseObservation = observePhysicalPose(
      compiler.motion.audit.inspection,
      profile,
      supports,
      targets,
    );
    observation.strictPhysical = strict;
    if (strict.anchor.error > 0.001 || strict.rom.violation > 0.0001) {
      observation.rejection =
        "Fitted Stand started outside physical anchor or ROM bounds";
      return { profile, observation };
    }
    return { profile, observation, projected: targets };
  }
}

/**
 * Observe actual anchors, limits and signed carrier heights without changing a
 * pose.
 */
function observePhysicalPose(
  inspection: IAutoMovieCompilerInspection,
  profile: IAutoMoviePhysicalProfile,
  supports: ISupportSubject["supports"],
  poses: Readonly<Record<string, IAutoMovieRigidTransform>>,
): IPhysicalPoseObservation {
  let anchor: IPhysicalPoseObservation["anchor"] = { joint: "", error: 0 };
  for (const { joint, gap } of readJointGaps(profile, poses))
    if (gap > anchor.error) anchor = { joint, error: gap };
  let rom: IPhysicalPoseObservation["rom"] = {
    joint: "",
    axis: "x",
    violation: 0,
  };
  for (const joint of profile.joints) {
    const parent: IAutoMovieRigidTransform = poses[joint.parent]!;
    const child: IAutoMovieRigidTransform = poses[joint.child]!;
    const measured: ReturnType<typeof inspection.jointLimits> =
      inspection.jointLimits(joint, parent, child);
    if (!measured.success) throw new Error(JSON.stringify(measured.errors));
    for (const { axis, violation } of measured.value)
      if (violation > rom.violation) rom = { joint: joint.id, axis, violation };
  }
  const carrierGaps: IPhysicalPoseObservation["carrierGaps"] = {};
  for (const segment of profile.segments)
    if (
      Object.values(supports).some((bones: readonly string[]): boolean => bones.includes(segment.bone))
    )
      carrierGaps[segment.bone] = Object.fromEntries(
        segment.shapes.map(
          (shape: (typeof segment.shapes)[number]): [string, number] => [
            shape.id,
            AutoMovieGeometryPhysics.preparePhysicalShapeBounds(shape)(
              poses[segment.bone]!,
            ).min.y,
          ],
        ),
      );
  return {
    root: poses[findRoot(profile)]!,
    center: readBodyCentre(profile, poses).position,
    anchor,
    rom,
    carrierGaps,
  };
}

/** Require the unique physical segment that is not a joint child. */
function findRoot(profile: IAutoMoviePhysicalProfile): string {
  const children: Set<string> = new Set(
    profile.joints.map((joint): string => joint.child),
  );
  const roots: IAutoMoviePhysicalSegment[] = profile.segments.filter(
    (segment: IAutoMoviePhysicalSegment): boolean =>
      !children.has(segment.bone),
  );
  if (roots.length !== 1)
    throw new Error(`Ambiguous support root for ${profile.id}`);
  return roots[0]!.bone;
}
