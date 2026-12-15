import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreHingedArmSwivel,
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRomTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareFitHumanLimb } from "../arm-pose-planning/prepareFitHumanLimb";
import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareReadHumanLimbSeed } from "../body-kinematics/prepareReadHumanLimbSeed";
import type { prepareArm } from "../collider-audit/auto-movie-motion-human-audit-tangle/prepareArm";
import { HUMAN_CLEARANCE_ROUNDS } from "../pose-clearance/HUMAN_CLEARANCE_ROUNDS";
import { prepareClosePreparedLimb } from "../prepared-track-sampling/prepareClosePreparedLimb";
import { preparePlacePreparedBone } from "../prepared-track-sampling/preparePlacePreparedBone";
import { prepareReadPreparedLimbFrame } from "../prepared-track-sampling/prepareReadPreparedLimbFrame";
import { prepareReadPreparedScalar } from "../prepared-track-sampling/prepareReadPreparedScalar";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import { preparePickUpExcursion } from "./preparePickUpExcursion";
import { projectPickUpApproach } from "./projectPickUpApproach";

/**
 * Refit one obstructed key on the composed posture, preserving finger tracks.
 *
 * Use the elbow circle about the shoulder-wrist line (Tolani, Goswami and
 * Badler 2000, section 3.2.4). The left arm's swivel is already mirrored in
 * the track. Measure the result after applying the same clamps as playback.
 */
export function repairPickUpLimb(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  track: IAutoMovieMotionHumanPreparedLimb,
  posture: IAutoMovieMotionHumanPosture,
  shown: IAutoMovieResolvedBones,
  obstacle: AutoMovieHumanoidBone,
  segment: AutoMovieHumanoidBone,
  start: number,
  time: number,
  end: number,
  closed: number,
  tangle: ReturnType<typeof prepareArm>,
  withinRates: (changed: IAutoMovieMotionHumanPreparedLimb) => boolean,
  rejected: IRejected,
): IAutoMovieMotionHumanPreparedLimb | undefined {
  if (time <= start || start < track.start || end > track.end)
    return undefined;
  const { body } = context;
  const limb: "leftArm" | "rightArm" = side === "left" ? "leftArm" : "rightArm";
  const { chain, parent } = body.chains[limb]!;
  const hand: IAutoMovieResolvedBone = shown[AutoMovieCoreBoneIndex[chain.effector]]!;
  const elbow: IAutoMovieResolvedBone = shown[AutoMovieCoreBoneIndex[chain.lower]]!;
  const shoulder: IAutoMovieResolvedBone = shown[AutoMovieCoreBoneIndex[chain.upper]]!;
  const requested: IAutoMovieRigidTransform = prepareReadPreparedLimbFrame(track)(time);
  const angles: IAutoMovieVector3 | undefined =
    track.wrist === undefined ? undefined : prepareReadPreparedVector(track.wrist)(time);
  const root: IAutoMovieRigidTransform = preparePlacePreparedBone(body, parent!)(posture);
  const close: ReturnType<typeof prepareClosePreparedLimb> = prepareClosePreparedLimb(body, limb);
  const wrist: ReturnType<typeof preparePlacePreparedBone> = preparePlacePreparedBone(body, chain.effector);
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> = prepareAssembleHumanPosture(body);
  const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const swivel: number = prepareReadPreparedScalar(track.swivel)(time);
  const twist: number = prepareReadPreparedScalar(track.twist)(time);
  const radians: number = Math.PI / 180;
  const { step, limits, prepare } = preparePickUpExcursion(start, time, end);
  const bendSwivel = prepare("swivel", track.swivel);
  const bendTwist = prepare("twist", track.twist);
  const bendPosition = prepare("position", track.position);
  const trial: IAutoMovieMotionHumanPosture = { ...posture, joints: { ...posture.joints } };
  function write(joint: IAutoMovieJointPose): void {
    trial.joints[joint.bone] = [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0];
  }
  function place(
    turn: number,
    roll: number,
    position: IAutoMovieVector3,
  ): void {
    const placed: ReturnType<typeof close> = close(root, {
      position, swivel: swivel + turn, twist: twist + roll,
      ...(angles === undefined ? { rotation: requested.rotation } : { wrist: angles }),
    });
    write(placed.upper);
    write(placed.lower);
    write(placed.end);
  }
  function candidate(
    turn: number,
    roll: number,
    displacement?: IAutoMovieVector3,
  ): IAutoMovieMotionHumanPreparedLimb | undefined {
    if (Math.abs(turn) > limits.swivel || Math.abs(roll) > limits.twist ||
        (displacement !== undefined && AutoMovieCoreVector3.length(displacement) > limits.position)) {
      ++rejected.bounds;
      return undefined;
    }
    const position: IAutoMovieVector3 = displacement === undefined
      ? requested.position : AutoMovieCoreVector3.add(requested.position, displacement);
    place(turn, roll, position);
    const reached: IAutoMovieRigidTransform = wrist(trial);
    // The acquisition was certified on the displayed wrist, which may have
    // been clamped. A change of its frame invalidates the material receipt.
    if ((time >= closed &&
        AutoMovieCoreQuaternion.angle(reached.rotation, hand.worldRotation) > AutoMovieCoreRomTolerance * radians) ||
        AutoMovieCoreVector3.distance(
          displacement === undefined ? hand.worldPosition : position, reached.position,
        ) > AutoMovieCoreFilmTolerance.REFINEMENT) {
      ++rejected.reach;
      return undefined;
    }
    if (tangle(bones(assemble(trial).pose), undefined, (x: number): boolean => x > 0) > 0) {
      ++rejected.collision;
      return undefined;
    }
    const rolled: ReturnType<typeof bendTwist> = bendTwist([roll]);
    const moved: ReturnType<typeof bendPosition> = rolled === undefined || displacement === undefined
      ? track.position : bendPosition([displacement.x, displacement.y, displacement.z]);
    if (rolled === undefined || moved === undefined) {
      ++rejected.speed;
      return undefined;
    }
    const turned: ReturnType<typeof bendSwivel> = bendSwivel([turn]);
    if (turned === undefined) return undefined;
    const changed: IAutoMovieMotionHumanPreparedLimb = {
      ...track, swivel: turned, twist: rolled, position: moved,
    };
    return withinRates(changed) ? changed : undefined;
  }
  const proximal: boolean = segment === chain.upper || segment === chain.lower;
  // Only a proximal collision can be resolved by swivelling a fixed hand.
  if (proximal) {
    const pose: IAutoMoviePose = assemble(posture).pose;
    const shownSeed: IAutoMovieSwivelSeed | null = prepareReadHumanLimbSeed(body, limb)(pose);
    if (shownSeed !== null) {
      const fit: ReturnType<typeof prepareFitHumanLimb> = prepareFitHumanLimb(body, limb, "key");
      context.work?.({ kind: "fit", operation: "fitHumanLimb", command: "AutoMovieMotionHumanGrip.preparePickUp" });
      const other: ReturnType<typeof fit> = fit(pose, {
        point: hand.worldPosition, rotation: hand.worldRotation, bend: elbow.worldPosition,
      }, [side === "left" ? "right" : "left"], undefined, {
        ...shownSeed,
        steps: Math.ceil(limits.swivel / step),
        tolerance: AutoMovieCoreHingedArmSwivel.RESOLUTION,
      });
      const seed: IAutoMovieSwivelSeed | null = other.success ? other.value.seed : null;
      if (seed !== null) {
        const turned: ReturnType<typeof candidate> = candidate(
          AutoMovieCoreMath.shortestDegrees(seed.swivel - swivel / radians) * radians,
          (seed.twist ?? 0) * radians - twist,
        );
        if (turned !== undefined) return turned;
      }
    }
    // Opposite half-turns share one endpoint but have opposite rates.
    for (let i: number = 1; i * step <= limits.swivel; ++i) {
      const nearer: ReturnType<typeof candidate> =
        candidate(i * step, 0) ?? candidate(-i * step, 0);
      if (nearer !== undefined) return nearer;
    }
  }
  if (time >= closed || end > closed) return undefined;

  function score(turn: number, roll: number, point: IAutoMovieVector3): number {
    place(turn, roll, point);
    return tangle(bones(assemble(trial).pose));
  }
  function admit(turn: number, roll: number, point: IAutoMovieVector3): ReturnType<typeof candidate> {
    return candidate(turn, roll, AutoMovieCoreVector3.subtract(point, requested.position));
  }
  const radius: number = body.measure.forearmRadius;
  const translated: ReturnType<typeof candidate> =
    projectPickUpApproach(hand.worldPosition, radius, 0, false, score, admit);
  if (translated !== undefined) return translated;

  // A clamped wrist or an authored clinical wrist can move a fingertip
  // with the elbow. Project translation, swivel and forearm twist
  // together, also for distal collisions.
  const coupled: ReturnType<typeof candidate> =
    projectPickUpApproach(hand.worldPosition, radius, 0, true, score, admit);
  if (coupled !== undefined) return coupled;
  for (let i: number = 1; i <= HUMAN_CLEARANCE_ROUNDS; ++i) {
    for (const turn of [i * step, -i * step]) {
      if (!proximal) {
        const rotated: ReturnType<typeof candidate> = candidate(turn, 0) ?? candidate(0, turn);
        if (rotated !== undefined) return rotated;
      }
      const moved: ReturnType<typeof candidate> =
        projectPickUpApproach(hand.worldPosition, radius, turn, true, score, admit);
      if (moved !== undefined) return moved;
    }
  }
  // A flat or changing active pair can leave the local gradient blocked.
  // Follow the shoulder pole away from the obstacle, bounded by arm reach.
  const away: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    shoulder.worldPosition, shown[AutoMovieCoreBoneIndex[obstacle]]!.worldPosition,
  );
  if (AutoMovieCoreVector3.length(away) === 0 || radius <= 0) return undefined;
  const axis: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(away);
  const reach: number = body.measure.upperArm + body.measure.forearm;
  for (let step: number = 1; step <= HUMAN_CLEARANCE_ROUNDS; ++step) {
    const distance: number = step * radius;
    if (distance > reach || distance > limits.position) break;
    const moved: ReturnType<typeof candidate> =
      candidate(0, 0, AutoMovieCoreVector3.scale(axis, distance));
    if (moved !== undefined) return moved;
  }
  return undefined;
}

interface IRejected {
  bounds: number;
  reach: number;
  collision: number;
  speed: number;
}
