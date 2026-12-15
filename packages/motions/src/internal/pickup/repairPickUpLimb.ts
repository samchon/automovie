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
import type { prepareArm } from "../collider-audit/auto-movie-motion-human-audit-tangle/prepareArm";
import { HUMAN_CLEARANCE_ROUNDS } from "../pose-clearance/HUMAN_CLEARANCE_ROUNDS";
import { prepareClosePreparedLimb } from "../prepared-track-sampling/prepareClosePreparedLimb";
import { preparePlacePreparedBone } from "../prepared-track-sampling/preparePlacePreparedBone";
import { prepareReadPreparedLimbFrame } from "../prepared-track-sampling/prepareReadPreparedLimbFrame";
import { prepareReadPreparedScalar } from "../prepared-track-sampling/prepareReadPreparedScalar";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import { bendPickUpCurve } from "./bendPickUpCurve";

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
): IAutoMovieMotionHumanPreparedLimb | undefined {
  if (track.weight || track.mask || track.source !== undefined ||
      track.on !== undefined || time <= start)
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
    const position: IAutoMovieVector3 = displacement === undefined
      ? requested.position : AutoMovieCoreVector3.add(requested.position, displacement);
    place(turn, roll, position);
    const reached: IAutoMovieRigidTransform = wrist(trial);
    // The acquisition was certified on the displayed wrist, which may have
    // been clamped. A change of its frame invalidates the material receipt.
    if (time >= closed &&
        AutoMovieCoreQuaternion.angle(reached.rotation, hand.worldRotation) > AutoMovieCoreRomTolerance * radians)
      return undefined;
    if (AutoMovieCoreVector3.distance(
      displacement === undefined ? hand.worldPosition : position, reached.position,
    ) > AutoMovieCoreFilmTolerance.REFINEMENT)
      return undefined;
    if (tangle(bones(assemble(trial).pose), undefined, (x: number): boolean => x > 0) > 0)
      return undefined;
    return {
      ...track,
      swivel: bendPickUpCurve(track.swivel, start, time, end, [turn]),
      twist: bendPickUpCurve(track.twist, start, time, end, [roll]),
      position: displacement === undefined ? track.position : bendPickUpCurve(
        track.position, start, time, end, [displacement.x, displacement.y, displacement.z],
      ),
    };
  }
  const proximal: boolean = segment === chain.upper || segment === chain.lower;
  // Only a proximal collision can be resolved by swivelling a fixed hand.
  if (proximal) {
    const fit: ReturnType<typeof prepareFitHumanLimb> = prepareFitHumanLimb(body, limb, "key");
    const pose: IAutoMoviePose = assemble(posture).pose;
    context.work?.({ kind: "fit", operation: "fitHumanLimb", command: "AutoMovieMotionHumanGrip.preparePickUp" });
    const other: ReturnType<typeof fit> = fit(pose, {
      point: hand.worldPosition, rotation: hand.worldRotation, bend: elbow.worldPosition,
    }, [side === "left" ? "right" : "left"]);
    const seed: IAutoMovieSwivelSeed | null = other.success ? other.value.seed : null;
    if (seed !== null) {
      const turned: ReturnType<typeof candidate> = candidate(
        AutoMovieCoreMath.shortestDegrees(seed.swivel - swivel / radians) * radians,
        (seed.twist ?? 0) * radians - twist,
      );
      if (turned !== undefined) return turned;
    }
    const step: number = AutoMovieCoreHingedArmSwivel.reach({});
    for (let angle: number = step; angle <= 180; angle += step) {
      const nearer: ReturnType<typeof candidate> =
        candidate(angle * radians, 0) ?? candidate(-angle * radians, 0);
      if (nearer !== undefined) return nearer;
    }
  }
  if (time >= closed || end > closed) return undefined;

  // Project the free wrist out of the collision before closure. As in
  // prepareKeepHumanClearanceRestore, take central differences on the
  // displayed arm. Here the score is in degrees, so divide by its slope
  // in degrees per metre to recover the displacement (Newton projection).
  const h: number = AutoMovieCoreFilmTolerance.REFINEMENT;
  function score(point: IAutoMovieVector3): number {
    place(0, 0, point);
    return tangle(bones(assemble(trial).pose));
  }
  let point: IAutoMovieVector3 = hand.worldPosition;
  for (let step: number = 0; step < HUMAN_CLEARANCE_ROUNDS; ++step) {
    const { x, y, z } = point;
    const excess: number = score(point);
    if (excess === 0) break;
    const descent: IAutoMovieVector3 = {
      x: score({ x: x - h, y, z }) - score({ x: x + h, y, z }),
      y: score({ x, y: y - h, z }) - score({ x, y: y + h, z }),
      z: score({ x, y, z: z - h }) - score({ x, y, z: z + h }),
    };
    const length: number = AutoMovieCoreVector3.length(descent);
    if (length === 0) break;
    const distance: number = Math.min(body.measure.forearmRadius, h + 2 * h * excess / length);
    point = AutoMovieCoreVector3.add(point, AutoMovieCoreVector3.scale(descent, distance / length));
    const moved: ReturnType<typeof candidate> =
      candidate(0, 0, AutoMovieCoreVector3.subtract(point, requested.position));
    if (moved !== undefined) return moved;
  }
  // A flat or changing active pair can leave the local gradient blocked.
  // Follow the shoulder pole away from the obstacle, bounded by arm reach.
  const away: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    shoulder.worldPosition, shown[AutoMovieCoreBoneIndex[obstacle]]!.worldPosition,
  );
  const radius: number = body.measure.forearmRadius;
  if (AutoMovieCoreVector3.length(away) === 0 || radius <= 0) return undefined;
  const axis: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(away);
  const reach: number = body.measure.upperArm + body.measure.forearm;
  for (let step: number = 1; step <= HUMAN_CLEARANCE_ROUNDS; ++step) {
    const distance: number = step * radius;
    if (distance > reach) break;
    const moved: ReturnType<typeof candidate> =
      candidate(0, 0, AutoMovieCoreVector3.scale(axis, distance));
    if (moved !== undefined) return moved;
  }
  return undefined;
}
