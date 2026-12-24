import type { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryPhysics,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerInspection,
  IAutoMovieFootfallPattern,
  IAutoMovieHumanInput,
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { sdkBody } from "../../fixtures/e2e-template-sdk/internal/sdkBody";
import { PhysicalModelFixtures } from "../engine/PhysicalModelFixtures";
import type { ISupportSubject } from "./ISupportSubject";
import { preparePhysicalSupportInput } from "./preparePhysicalSupportInput";
import { readBodyCentre } from "./readBodyCentre";
import { readJointGaps } from "./readJointGaps";
import { tracePhysicalSupportOnset } from "./tracePhysicalSupportOnset";

/**
 * Let a person and a body on four legs stand, and optionally be pushed.
 *
 * - `quiet`: one second without a push.
 * - `onset`: every measurement of the first 18 intervals.
 * - `matrix`: also six seconds with a nudge, with a push that one step can catch
 *   and with one that no step can.
 *
 * One line of JSON is printed for each case.
 *
 * @returns What each body did wrong.
 */
export async function qualifyPhysicalSupport(
  compiler: AutoMovieCompiler,
  selection: qualifyPhysicalSupport.Selection,
): Promise<string[]> {
  const inspection: IAutoMovieCompilerInspection = compiler.motion.audit.inspection;
  const failures: string[] = [];
  const prepare: number = performance.now();
  const human: IAutoMovieHumanInput = sdkBody("m-average");
  const physical = compiler.model.product(human, { type: "profile" });
  if (!physical.success) throw new Error(JSON.stringify(physical.errors));
  // @todo The second body waits for `compiler.model` to give the physical profile
  //   of a compiled quadruped and of a table. Then they stand in its place.
  const four: IAutoMoviePhysicalProfile = PhysicalModelFixtures.quadrupod();
  const subjects: readonly ISupportSubject[] = [
    {
      profile: physical.value,
      supports: { leftFoot: ["leftFoot", "leftToes"], rightFoot: ["rightFoot", "rightToes"] },
      stand: human,
    },
    {
      profile: four,
      supports: Object.fromEntries(
        four.segments
          .filter(({ bone }): boolean => !four.joints.some((
            { parent },
          ): boolean => parent === bone))
          .map(({ bone }): [string, string[]] => [bone, [bone]]),
      ),
    },
  ];
  const providerPreparationMs: number = performance.now() - prepare;
  console.log(JSON.stringify({ selection, providerPreparationMs }));
  for (const subject of subjects) {
    const { profile } = subject;
    let stand: preparePhysicalSupportInput.IStand | undefined;
    const cases: Case[] = [{ name: "quiet", duration: 1, push: 0 }];
    if (selection === "onset")
      cases.push({ ...cases[0]!, reactionSeconds: 0.2 });
    if (selection === "matrix")
      cases.push(
        { name: "sustained", duration: 6, push: 0.005 },
        // The capture point moves by half the height of the centre of mass, which a
        // leg that reaches the floor from there spans with one step.
        { name: "recover", duration: 6, push: 0.5 },
        // Two and a half times the height is farther than any such leg reaches.
        { name: "fall", duration: 6, push: 2.5 },
      );
    for (const work of cases) {
      const started: number = performance.now();
      const cpu: NodeJS.CpuUsage = process.cpuUsage();
      try {
        if (subject.stand !== undefined && selection !== "onset")
          stand ??=
            preparePhysicalSupportInput.stand(compiler, subject.stand, subject);
        const {
          input,
          body,
          floorOffset,
          start,
        }: preparePhysicalSupportInput.IResult = preparePhysicalSupportInput(
          subject,
          work.duration,
          work.push,
          stand,
        );

        if (selection === "onset") {
          await tracePhysicalSupportOnset.run(
            inspection,
            input,
            floorOffset,
            work.reactionSeconds,
          );
          continue;
        }
        const integrationStarted: number = performance.now();
        const solved: ReturnType<typeof inspection.simulation> = inspection.simulation(
          input,
        );
        if (!solved.success) {
          failures.push(
            `${profile.id}/${work.name}: ${JSON.stringify(solved.errors)}`,
          );
          continue;
        }
        const run: IAutoMovieCompilerInspection.ISimulation = solved.value;
        const integrationMs: number = performance.now() - integrationStarted;
        const floors: FloorSample[] = floorSamples(run, body.id);
        const observations: ReturnType<typeof inspect> = inspect(
          inspection,
          run,
          body,
          work,
          start.rootBone,
          floors,
        );
        console.log(
          JSON.stringify({
            provider: profile.id,
            mass: profile.mass,
            work,
            rate: input.rate,
            substeps: input.substeps,
            floorOffset,
            start,
            perturbation: input.impulses[0],
            integrationMs,
            ...observations,
            wallMs: performance.now() - started,
            cpu: process.cpuUsage(cpu),
            peakRssKiB: process.resourceUsage().maxRSS,
          }),
        );
        for (const fault of observations.failures)
          failures.push(`${profile.id}/${work.name}: ${fault}`);
      } catch (error) {
        const message: string =
          error instanceof Error ? error.message : String(error);
        console.log(
          JSON.stringify({ provider: profile.id, work, error: message }),
        );
        failures.push(`${profile.id}/${work.name}: ${message}`);
      }
    }
  }
  return failures;
}

/** The input of {@link qualifyPhysicalSupport}. */
export namespace qualifyPhysicalSupport {
  /** Which cases to run. */
  export type Selection = "quiet" | "onset" | "matrix";
}

/** How far a planted foot or a standing body may move before a film shows it, metres. */
const FILM: number = 0.005;

/** A resolved cache interval carrying physical contact evidence from the floor. */
type FloorSample = {
  bone: string;
  seconds: number;
  normalImpulse: number;
};

/** Late native measurements using metres, radians, seconds and newtons. */
type QuietMetrics = {
  height: number;
  drift: number;
  speed: number;
  anchor: number;
  limit: number;
  /** The impulse the floor gave, newton seconds. */
  impulse: number;
  /** The impulse that carries the weight and gives the change of speed. */
  carried: number;
  /** What the weight gives in one output interval, within which a load is placed. */
  resolution: number;
  patches: PatchMetrics[];
};

/** The measured extent, motion and real contact sample count of a support. */
type PatchMetrics = {
  bone: string;
  lowest: number;
  highest: number;
  drift: number;
  creep: number;
  /** How far a turn of the support moved its farthest point, metres. */
  turned: number;
  missing: number;
};

/** A distinct support outcome and observation duration. */
type Case = {
  name: "quiet" | "sustained" | "recover" | "fall";
  duration: number;
  /** See {@link preparePhysicalSupportInput}. */
  push: number;
  reactionSeconds?: number;
};

/** Track actual signed patch height and qualified native support events. */
function inspect(
  inspection: IAutoMovieCompilerInspection,
  run: IAutoMovieCompilerInspection.ISimulation,
  body: IAutoMoviePhysicalSimulationInput.IBody,
  work: Case,
  rootBone: string,
  floors: readonly FloorSample[],
): {
  failures: string[];
  rootHeight: number;
  recovery:
    | IAutoMoviePhysicalRecoveryState
    | undefined;
  quiet?: QuietMetrics;
  preImpulseTrackingSeconds?: number;
} {
  const rootHeight: number = run.playback.at(work.duration).bodies[body.id]![
    rootBone
  ]!.position.y;
  const recovery:
    | IAutoMoviePhysicalRecoveryState
    | undefined = run.playback.recovery[body.id];
  const failures: string[] = [];
  if (!recovery) failures.push("No native support assessment");
  if (work.name === "quiet" || work.name === "sustained") {
    const quiet: QuietMetrics = quietMetrics(
      inspection,
      run,
      body,
      work,
      floors,
    );
    if (
      recovery?.last !== "supported" ||
      recovery.steps.length !== 0 ||
      run.steps[
        Math.round(work.duration * run.playback.rate)
      ]?.released?.includes(body.id)
    )
      failures.push("Quiet stance requested recovery or released the body");
    if (
      quiet.height > FILM ||
      quiet.drift > FILM ||
      // A quarter of a second at this speed passes the film's bound.
      quiet.speed > FILM / 0.25 ||
      quiet.anchor > 0.001 ||
      quiet.limit > 0.0001 ||
      Math.abs(quiet.impulse - quiet.carried) > quiet.resolution
    )
      failures.push(
        "Quiet body exceeded height, drift, speed, anchor, ROM or floor-load bounds",
      );
    for (const patch of quiet.patches)
      if (
        patch.drift > FILM ||
        patch.creep > 0.001 ||
        patch.lowest < -0.001 ||
        patch.highest > 0.001 ||
        patch.highest - patch.lowest > 0.0002 ||
        patch.turned > FILM ||
        patch.missing !== 0
      )
        failures.push(
          `${patch.bone}: quiet patch failed contact, sole or drift bounds`,
        );
    return { failures, rootHeight, recovery, quiet };
  }
  // A body has fallen once anything but its supports lies on the floor.
  const supports: ReadonlySet<string> = new Set(
    body.balance!.pattern.limbs.flatMap(
      ({ bone, contacts }): string[] => contacts ?? [bone],
    ),
  );
  const fallen: boolean = floors.some(
    ({ bone }: FloorSample): boolean => !supports.has(bone),
  );
  const impulse: IAutoMoviePhysicalSimulationInput.IInput["impulses"][number] =
    run.input.impulses[0]!;
  const substeps: number = run.input.substeps!;
  const preImpulseTrackingSeconds: number =
    ((impulse.step - 1) * substeps + 1) / (run.input.rate * substeps);

  // The first tracking call of this interval runs before applying its impulse.
  if (
    recovery?.steps.some(
      (step): boolean => step.start <= preImpulseTrackingSeconds,
    )
  )
    failures.push("Body stepped before the declared perturbation");
  if (
    work.name === "recover" &&
    (!recovery ||
      recovery.last !== "supported" ||
      !recovery.landings?.length ||
      Object.keys(recovery.offsets).length === 0 ||
      !recovery.rootOffset ||
      fallen)
  )
    failures.push("Recovery failed to finish supported with a real landing");
  if (
    work.name === "fall" &&
    (recovery?.last !== "unrecoverable" || !fallen)
  )
    failures.push("Fall failed to become unrecoverable and reach the floor");
  for (const landing of recovery?.landings ?? []) {
    const step: NonNullable<typeof recovery>["steps"][number] | undefined =
      recovery?.steps.find(
        (candidate): boolean =>
          candidate.bone === landing.bone &&
          candidate.end <= landing.time &&
          candidate.resolved?.status === "landed" &&
          candidate.resolved.time === landing.time,
      );
    const limb: IAutoMovieFootfallPattern["limbs"][number] | undefined =
      body.balance!.pattern.limbs.find(
        (candidate: IAutoMovieFootfallPattern["limbs"][number]): boolean =>
          candidate.bone === landing.bone,
      );
    const tick: number = Math.round(
      landing.time * run.playback.rate * substeps,
    );

    // Tracking reads the last integrated tick. The ledger sums its output interval.
    const seconds: number = Math.ceil((tick - 1) / substeps) /
      run.playback.rate;
    if (
      !step ||
      Math.hypot(
        landing.position.x - step.to.point[0],
        landing.position.z - step.to.point[1],
      ) > 0.025
    )
      failures.push(
        `Landing missed its completed step's 25 mm target at ${landing.time} s`,
      );
    if (
      !limb ||
      !floors.some(
        (sample: FloorSample): boolean =>
          sample.seconds === seconds &&
          (limb.contacts ?? [limb.bone]).includes(sample.bone),
      )
    )
      failures.push(
        `Landing ${landing.bone} at ${landing.time} s (tick ${tick}) has no upward floor load in receipt frame ${seconds} s`,
      );
  }
  return { failures, rootHeight, recovery, preImpulseTrackingSeconds };
}

/** Measure quiet stance from cache poses, actual contact impulses and joint bounds. */
function quietMetrics(
  inspection: IAutoMovieCompilerInspection,
  run: IAutoMovieCompilerInspection.ISimulation,
  body: IAutoMoviePhysicalSimulationInput.IBody,
  work: Case,
  floors: readonly FloorSample[],
): QuietMetrics {
  const profile: IAutoMoviePhysicalProfile = body.profile;
  const window: number = work.name === "quiet" ? 0.25 : 4;
  const start: number = work.duration - window;
  const first: IAutoMoviePhysicalFrame = run.steps[0]!.frame;
  const late: readonly IAutoMoviePhysicalFrame[] = run.steps.map(({ frame }) => frame).filter(
    (frame: IAutoMoviePhysicalFrame): boolean => frame.time >= start,
  );
  const center = (frame: IAutoMoviePhysicalFrame): readBodyCentre.IMotion =>
    readBodyCentre(profile, frame.bodies[body.id]!);
  const initial: readBodyCentre.IMotion = center(first);
  let height: number = 0;
  let drift: number = 0;
  let speed: number = 0;
  let anchor: number = 0;
  let limit: number = 0;
  for (const frame of late) {
    const { position, velocity }: readBodyCentre.IMotion = center(frame);
    height = Math.max(height, Math.abs(position.y - initial.position.y));
    drift = Math.max(drift, horizontal(position, initial.position));
    speed = Math.max(speed, Math.hypot(velocity.x, velocity.z));
    for (const { gap } of readJointGaps(profile, frame.bodies[body.id]!))
      anchor =
      Math.max(anchor, gap);
    for (const joint of profile.joints) {
      const parent: IAutoMovieRigidTransform =
        frame.bodies[body.id]![joint.parent]!;
      const child: IAutoMovieRigidTransform =
        frame.bodies[body.id]![joint.child]!;
      const measured: ReturnType<typeof inspection.jointLimits> =
        inspection.jointLimits(joint, parent, child);
      if (!measured.success) throw new Error(JSON.stringify(measured.errors));
      for (const coordinate of measured.value)
        limit = Math.max(limit, coordinate.violation);
    }
  }
  const patches: PatchMetrics[] = body.balance!.pattern.limbs.map(
    (limb: IAutoMovieFootfallPattern["limbs"][number]): PatchMetrics => {
      const bones: readonly string[] = limb.contacts ?? [limb.bone];
      const contacts: Set<number> = new Set(
        floors
          .filter((sample: FloorSample): boolean => bones.includes(sample.bone))
          .map((sample: FloorSample): number => sample.seconds),
      );
      const readEndpoint = AutoMovieGeometryPhysics.preparePhysicalSupportPoint(
        limb.localPoint,
      );
      const origin: IAutoMovieVector3 = endpoint(first);
      const lateOrigin: IAutoMovieVector3 = endpoint(late[0]!);
      let lowest: number = Infinity;
      let highest: number = -Infinity;
      let drift: number = 0;
      let creep: number = 0;
      let angle: number = 0;
      let missing: number = 0;
      for (const frame of late) {
        const poses: IAutoMoviePhysicalFrame["bodies"][string] = frame.bodies[body.id]!;
        const sole: number = tracePhysicalSupportOnset.patchHeight(
          profile,
          limb,
          poses,
        );
        lowest = Math.min(lowest, sole);
        highest = Math.max(highest, sole);
        drift = Math.max(drift, horizontal(endpoint(frame), origin));
        creep = Math.max(creep, horizontal(endpoint(frame), lateOrigin));
        if (!contacts.has(frame.time)) ++missing;
        for (const bone of bones) {
          const relative: IAutoMovieRigidTransform["rotation"] =
            AutoMovieGeometryQuaternion.multiply(
              poses[bone]!.rotation,
              AutoMovieGeometryQuaternion.inverse(first.bodies[body.id]![bone]!.rotation),
            );
          angle = Math.max(
            angle,
            2 *
              Math.atan2(
                Math.hypot(relative.x, relative.y, relative.z),
                Math.abs(relative.w),
              ),
          );
        }
      }
      return {
        bone: limb.bone, lowest, highest, drift, creep, missing,
        turned: angle * reachOf(profile, bones, first.bodies[body.id]!, origin),
      };

      /** Evaluate the declared endpoint in the measured native pose. */
      function endpoint(frame: IAutoMoviePhysicalFrame): IAutoMovieVector3 {
        return readEndpoint(frame.bodies[body.id]![limb.bone]!);
      }
    },
  );
  const impulse: number =
    floors.reduce(
      (sum: number, sample: FloorSample): number =>
        sum + (sample.seconds > start ? sample.normalImpulse : 0),
      0,
    );
  const weight: number = profile.mass * 9.81;
  const gained: number = center(late.at(-1)!).velocity.y -
    center(late[0]!).velocity.y;
  return {
    height,
    drift,
    speed,
    anchor,
    limit,
    impulse,
    carried: weight * window + profile.mass * gained,
    resolution: weight / run.playback.rate,
    patches,
  };
}

/** The farthest a support's shapes reach from its point on the floor, level. */
function reachOf(
  profile: IAutoMoviePhysicalProfile,
  bones: readonly string[],
  poses: Readonly<Record<string, IAutoMovieRigidTransform>>,
  from: IAutoMovieVector3,
): number {
  let reach: number = 0;
  for (const { bone, shapes } of profile.segments)
    if (bones.includes(bone))
      for (const shape of shapes) {
        const { min, max } = AutoMovieGeometryPhysics.preparePhysicalShapeBounds(shape)(
          poses[bone]!,
        );
        reach = Math.max(reach, Math.hypot(
          Math.max(from.x - min.x, max.x - from.x),
          Math.max(from.z - min.z, max.z - from.z),
        ));
      }
  return reach;
}

/** Read upward impulse actually received by the body from a touching floor. */
function floorSamples(
  run: IAutoMovieCompilerInspection.ISimulation,
  body: string,
): FloorSample[] {
  const samples: FloorSample[] = [];
  for (const receipt of run.playback.contacts) {
    if (receipt.source !== "solver") continue;
    const side: "a" | "b" | undefined =
      receipt.a.body === body && receipt.b.body === "floor"
        ? "a"
        : receipt.b.body === body && receipt.a.body === "floor"
          ? "b"
          : undefined;
    if (!side) continue;
    for (const sample of receipt.samples ?? []) {
      const up: number = side === "a" ? -sample.normal.y : sample.normal.y;
      const impulse: number = sample.appliedImpulse?.[side] ?? sample.impulse;
      if (up > 0.5 && impulse > 0 && sample.separation <= 0)
        samples.push({
          bone: receipt[side].bone,
          seconds: sample.start,
          normalImpulse: impulse * up,
        });
    }
  }
  return samples;
}

/** Compare horizontal positions without counting vertical displacement. */
function horizontal(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}
