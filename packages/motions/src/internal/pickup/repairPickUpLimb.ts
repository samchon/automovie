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
  IAutoMovieSkeletonPoseResolution,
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
import { ZERO } from "../reference-frames/ZERO";
import { bendPickUpCurve } from "./bendPickUpCurve";
import { preparePickUpBend } from "./preparePickUpBend";
import { preparePickUpExcursion } from "./preparePickUpExcursion";
import { preparePickUpPeak } from "./preparePickUpPeak";
import { preparePickUpProbeChannel } from "./preparePickUpProbeChannel";
import { preparePickUpWrist } from "./preparePickUpWrist";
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
  withinRates: (
    changed: IAutoMovieMotionHumanPreparedLimb,
    summit: number,
    observe?: (
      excess: (probe: IAutoMovieMotionHumanPreparedLimb) => number,
    ) => void,
  ) => boolean,
  rejected: IRejected,
  independent: boolean,
): IAutoMovieMotionHumanPreparedLimb | undefined {
  if (time <= start || start < track.start || end > track.end) return undefined;
  const { body } = context;
  const limb: "leftArm" | "rightArm" = side === "left" ? "leftArm" : "rightArm";
  const { chain, parent } = body.chains[limb]!;
  const hand: IAutoMovieResolvedBone = shown[AutoMovieCoreBoneIndex[chain.effector]]!;
  const elbow: IAutoMovieResolvedBone = shown[AutoMovieCoreBoneIndex[chain.lower]]!;
  const shoulder: IAutoMovieResolvedBone = shown[AutoMovieCoreBoneIndex[chain.upper]]!;
  const requested: IAutoMovieRigidTransform = prepareReadPreparedLimbFrame(track)(
    time,
  );
  const angles: IAutoMovieVector3 | undefined =
    track.wrist === undefined
      ? undefined
      : prepareReadPreparedVector(track.wrist)(time);
  const root: IAutoMovieRigidTransform = preparePlacePreparedBone(body, parent!)(
    posture,
  );
  const close: ReturnType<typeof prepareClosePreparedLimb> = prepareClosePreparedLimb(
    body,
    limb,
  );
  const wrist: ReturnType<typeof preparePlacePreparedBone> = preparePlacePreparedBone(
    body,
    chain.effector,
  );
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> = prepareAssembleHumanPosture(
    body,
  );
  const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const swivel: number = prepareReadPreparedScalar(track.swivel)(time);
  const twist: number = prepareReadPreparedScalar(track.twist)(time);
  const radians: number = Math.PI / 180;
  const reach: number = body.measure.upperArm + body.measure.forearm;
  const degreesPerMetre: number = 1 / (radians * reach);
  const solve: ReturnType<typeof preparePickUpPeak> = preparePickUpPeak();
  const fixed: boolean = independent && !("work" in context);
  function excursion(summit: number) {
    const { step, swivel, travel, prepare } = preparePickUpExcursion(
      start,
      time,
      end,
      summit,
      solve,
    );
    const { swivel: spin, twist: roll, position: shift } = track;
    const swivelBend: ReturnType<typeof preparePickUpBend> =
      preparePickUpBend(spin, start, summit, end, fixed);
    const twistBend: ReturnType<typeof preparePickUpBend> =
      preparePickUpBend(roll, start, summit, end, fixed);
    const positionBend: ReturnType<typeof preparePickUpBend> =
      preparePickUpBend(shift, start, summit, end, fixed);
    return {
      summit,
      step,
      swivel,
      travel,
      swivelBend,
      twistBend,
      positionBend,
      bendSwivel: prepare("swivel", spin, swivelBend),
      bendTwist: prepare("twist", roll, twistBend),
      bendPosition: prepare("position", shift, positionBend),
    };
  }
  const direct: ReturnType<typeof excursion> = excursion(time);
  const { step } = direct;
  const limits = {
    swivel: direct.swivel,
    twist: direct.travel("twist", track.twist),
    position: direct.travel("position", track.position),
  };
  const pivot: IAutoMovieVector3 | undefined = track.pivot === undefined
    ? undefined
    : AutoMovieCoreQuaternion.rotateVector(requested.rotation, track.pivot);
  let neighbours: ReturnType<typeof excursion>[] | undefined;
  const trial: IAutoMovieMotionHumanPosture = {
    ...posture,
    joints: { ...posture.joints },
  };
  // Only these three joints change at the obstruction. The rig overlay
  // propagates each edit to its descendants, including every finger.
  // Keep live projections on the complete assembly path.
  let source: IAutoMoviePose | undefined;
  let overlay: IAutoMovieSkeletonPoseResolution.IOverlayReader | undefined;
  function projected(bone: AutoMovieHumanoidBone): IAutoMovieJointPose {
    const [flexion, abduction, twist] = trial.joints[bone]!;
    return body.projection.values(bone, flexion, abduction, twist);
  }
  function trialBones(): IAutoMovieResolvedBones {
    if (!fixed) return bones(assemble(trial).pose);
    overlay ??=
      body.poseResolution.preparePose(source ??= assemble(posture).pose);
    return overlay.resolveMap([
      projected(chain.upper),
      projected(chain.lower),
      projected(chain.effector),
    ]);
  }
  function write(joint: IAutoMovieJointPose): void {
    trial.joints[joint.bone] =
      [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0];
  }
  function place(
    turn: number,
    roll: number,
    position: IAutoMovieVector3,
    tilt: IAutoMovieVector3 = ZERO,
  ): IAutoMovieVector3 {
    const goal = tilt === ZERO
      ? angles === undefined
        ? { rotation: requested.rotation }
        : { wrist: angles }
      : orientation.goal(tilt);
    // Position keys locate the socket. Reproduce the wrist origin from
    // the rotated offset just as prepareReadPreparedLimbFrame does.
    const point: IAutoMovieVector3 =
      pivot === undefined || goal.rotation === undefined || tilt === ZERO
        ? position
        : AutoMovieCoreVector3.add(
            position,
            AutoMovieCoreVector3.subtract(
              pivot,
              AutoMovieCoreQuaternion.rotateVector(goal.rotation, track.pivot!),
            ),
          );
    const placed: ReturnType<typeof close> = close(root, {
      position: point,
      swivel: swivel + turn,
      twist: twist + roll,
      ...goal,
    });
    write(placed.upper);
    write(placed.lower);
    write(placed.end);
    return point;
  }
  function via(
    curve: IAutoMovieMotionHumanPreparedLimb["swivel"],
    flanks: readonly [number, number] | undefined,
  ): IAutoMovieMotionHumanPreparedLimb["swivel"] {
    if (flanks === undefined) return curve;
    const incoming = bendPickUpCurve(
      curve,
      start,
      start + (time - start) / 2,
      time,
      [flanks[0]],
    );
    return bendPickUpCurve(incoming, time, time + (end - time) / 2, end, [
      flanks[1],
    ]);
  }
  function candidate(
    turn: number,
    roll: number,
    displacement?: IAutoMovieVector3,
    observe?: (
      excess: (probe: IAutoMovieMotionHumanPreparedLimb) => number,
    ) => void,
    tilt: IAutoMovieVector3 = ZERO,
    flanks?: readonly [number, number],
    clear?: IAutoMovieVector3,
  ): IAutoMovieMotionHumanPreparedLimb | undefined {
    if (Math.abs(turn) > limits.swivel || Math.abs(roll) > limits.twist ||
        (displacement !== undefined &&
          AutoMovieCoreVector3.length(displacement) > limits.position)) {
      ++rejected.bounds;
      return undefined;
    }
    const position: IAutoMovieVector3 = displacement === undefined
      ? requested.position
      : AutoMovieCoreVector3.add(requested.position, displacement);
    // A zero spatial score proves both reach and clearance before acquisition.
    // Subtracting and reapplying a displacement can round to a different point.
    if (!fixed || time >= closed || clear === undefined || !Object.is(position.x, clear.x) ||
        !Object.is(position.y, clear.y) || !Object.is(position.z, clear.z)) {
      const target: IAutoMovieVector3 = place(turn, roll, position, tilt);
      const reached: IAutoMovieRigidTransform = wrist(trial);
      // The acquisition was certified on the displayed wrist, which may have
      // been clamped. A change of its frame invalidates the material receipt.
      if ((time >= closed &&
          AutoMovieCoreQuaternion.angle(reached.rotation, hand.worldRotation) > AutoMovieCoreRomTolerance * radians) ||
          AutoMovieCoreVector3.distance(
            displacement === undefined ? hand.worldPosition : target, reached.position,
          ) > AutoMovieCoreFilmTolerance.REFINEMENT) {
        ++rejected.reach;
        return undefined;
      }
      if (tangle(trialBones(), undefined, (x: number): boolean => x > 0) > 0) {
        ++rejected.collision;
        return undefined;
      }
    }
    const oriented: IAutoMovieMotionHumanPreparedLimb =
      tilt === ZERO ? track : { ...track, ...orientation.bend(tilt) };
    function fit(
      span: ReturnType<typeof excursion>,
    ): IAutoMovieMotionHumanPreparedLimb | undefined {
      const report: typeof observe = span === direct ? observe : undefined;
      const rolled: ReturnType<typeof span.bendTwist> = span.bendTwist(
        [roll], report && (independent ? rollProbe.observe
          : (excess): void => report((probe): number => excess(probe.twist) / radians)),
      );
      const moved: ReturnType<typeof span.bendPosition> = rolled === undefined || displacement === undefined
        ? track.position : span.bendPosition(
          [displacement.x, displacement.y, displacement.z],
          report && (independent ? displacementProbe.observe
            : (excess): void => report((probe): number => excess(probe.position) * degreesPerMetre)),
        );
      const turned: ReturnType<typeof span.bendSwivel> = rolled === undefined || moved === undefined
        ? undefined
        : span.bendSwivel([turn]);
      if (rolled === undefined || moved === undefined || turned === undefined) {
        ++rejected.speed;
        return undefined;
      }
      const changed: IAutoMovieMotionHumanPreparedLimb = {
        ...oriented,
        swivel: via(turned, flanks),
        twist: rolled,
        position: moved,
      };
      return withinRates(changed, span.summit, report) ? changed : undefined;
    }
    const centered: ReturnType<typeof fit> = fit(direct);
    if (centered !== undefined || time >= closed || end > closed)
      return centered;
    // MoveIt2 5399d2990c18 validateAndImproveInterval bisects a failed
    // span. Use each flank midpoint as a free correction key. The
    // obstruction itself still has exactly the fitted offset.
    neighbours ??=
      [excursion(start + (time - start) / 2), excursion(time + (end - time) / 2)];
    for (const span of neighbours) {
      const adjusted: ReturnType<typeof fit> = fit(span);
      if (adjusted !== undefined) return adjusted;
    }
    return undefined;
  }
  const proximal: boolean = segment === chain.upper || segment === chain.lower;
  // Only a proximal collision can be resolved by swivelling a fixed hand.
  if (proximal) {
    const pose: IAutoMoviePose = assemble(posture).pose;
    source = pose;
    const shownSeed: IAutoMovieSwivelSeed | null = prepareReadHumanLimbSeed(body, limb)(
      pose,
    );
    if (shownSeed !== null) {
      const fit: ReturnType<typeof prepareFitHumanLimb> = prepareFitHumanLimb(
        body,
        limb,
        "key",
      );
      context.work?.({
        kind: "fit",
        operation: "fitHumanLimb",
        command: "AutoMovieMotionHumanGrip.preparePickUp",
      });
      const other: ReturnType<typeof fit> = fit(
        pose,
        {
          point: hand.worldPosition,
          rotation: hand.worldRotation,
          bend: elbow.worldPosition,
        },
        [side === "left" ? "right" : "left"],
        undefined,
        {
          ...shownSeed,
          steps: Math.ceil(limits.swivel / step),
          tolerance: AutoMovieCoreHingedArmSwivel.RESOLUTION,
        },
      );
      const seed: IAutoMovieSwivelSeed | null = other.success
        ? other.value.seed
        : null;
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

  function score(
    turn: number,
    roll: number,
    point: IAutoMovieVector3,
    tilt: IAutoMovieVector3,
    cutoff?: number,
    contacts?: Map<number, number>,
  ): number {
    // A midpoint must strictly improve the current maximum. Each term can
    // rule that out independently, from travel through the first deep pair.
    const travel: number = AutoMovieCoreVector3.distance(
      requested.position,
      point,
    );
    const bound: number = Math.max(
      (travel - limits.position) * degreesPerMetre,
      (Math.abs(turn) - limits.swivel) / radians,
      (Math.abs(roll) - limits.twist) / radians,
    );
    if (cutoff !== undefined && bound >= cutoff) return bound;
    const target: IAutoMovieVector3 = place(turn, roll, point, tilt);
    // A clamped limb can clear by missing the requested point. Include
    // that miss and the available travel in the same angular residual.
    const miss: number = AutoMovieCoreVector3.distance(
      wrist(trial).position,
      target,
    );
    const reach: number = (miss -
      AutoMovieCoreFilmTolerance.REFINEMENT) *
      degreesPerMetre;
    if (contacts !== undefined) {
      // Nonnegative keys belong to the collider pairs. Negative keys hold
      // kinematic limits, with -5 reserved for the subsequent playback.
      contacts.set(-1, (travel - limits.position) * degreesPerMetre);
      contacts.set(-2, (Math.abs(turn) - limits.swivel) / radians);
      contacts.set(-3, (Math.abs(roll) - limits.twist) / radians);
      contacts.set(-4, reach);
    }
    const residual: number = Math.max(bound, reach);
    if (cutoff !== undefined && residual >= cutoff) return residual;
    const collision: number = tangle(
      trialBones(),
      undefined,
      cutoff === undefined
        ? undefined
        : (degrees: number): boolean => degrees >= cutoff,
      undefined,
      contacts,
    );
    return Math.max(collision, residual);
  }
  function admit(
    turn: number, roll: number, point: IAutoMovieVector3, tilt: IAutoMovieVector3,
    _flanks: readonly [number, number], clear?: IAutoMovieVector3,
  ): ReturnType<typeof candidate> {
    return candidate(
      turn,
      roll,
      AutoMovieCoreVector3.subtract(point, requested.position),
      undefined,
      tilt,
      undefined,
      clear,
    );
  }
  const radius: number = body.measure.forearmRadius;
  const translated: ReturnType<typeof candidate> =
    projectPickUpApproach(hand.worldPosition, radius, 0, false, score, admit);
  if (translated !== undefined) return translated;

  // Keep each newly exposed velocity or clearance constraint active.
  // A correction on the way in must not undo one on the way out.
  const constraints: ((probe: IAutoMovieMotionHumanPreparedLimb) => number)[] = [];
  const rollProbe: ReturnType<typeof preparePickUpProbeChannel> =
    preparePickUpProbeChannel(direct.twistBend);
  const displacementProbe: ReturnType<typeof preparePickUpProbeChannel> =
    preparePickUpProbeChannel(direct.positionBend);
  function observe(
    excess: (probe: IAutoMovieMotionHumanPreparedLimb) => number,
  ): void {
    constraints.push(excess);
  }
  function coupledTrial(
    turn: number, roll: number, point: IAutoMovieVector3, tilt: IAutoMovieVector3, flanks: readonly [number, number],
    clear?: IAutoMovieVector3,
  ): ReturnType<typeof candidate> {
    return candidate(
      turn,
      roll,
      AutoMovieCoreVector3.subtract(point, requested.position),
      observe,
      tilt,
      flanks,
      clear,
    );
  }
  function playback(
    turn: number, roll: number, point: IAutoMovieVector3, tilt: IAutoMovieVector3, flanks: readonly [number, number],
  ): number {
    const delta: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      point,
      requested.position,
    );
    const shift: number[] = [delta.x, delta.y, delta.z];
    const spin: number[] = [roll];
    let worst: number = Math.max(
      rollProbe.excess(spin) / radians,
      displacementProbe.excess(shift) * degreesPerMetre,
    );
    if (constraints.length === 0) return worst;
    // Differentiate the rejected window only. The full curve speed and
    // composed posture checks still apply to every submitted solution.
    const probe: IAutoMovieMotionHumanPreparedLimb = {
      ...track,
      ...(tilt === ZERO ? {} : orientation.bend(tilt)),
      position: independent
        ? displacementProbe.curve(shift)
        : bendPickUpCurve(track.position, start, time, end, shift),
      swivel: via(
        fixed
          ? direct.swivelBend([turn])
          : bendPickUpCurve(track.swivel, start, time, end, [turn]),
        flanks,
      ),
      twist: independent
        ? rollProbe.curve(spin)
        : bendPickUpCurve(track.twist, start, time, end, spin),
    };
    for (const constraint of constraints)
      worst =
      Math.max(worst, constraint(probe));
    return worst;
  }
  const orientation: ReturnType<typeof preparePickUpWrist> =
    preparePickUpWrist(track, start, time, end, fixed);
  const coupled: ReturnType<typeof candidate> =
    projectPickUpApproach(
      hand.worldPosition,
      radius,
      0,
      true,
      score,
      coupledTrial,
      playback,
      orientation.free,
    );
  if (coupled !== undefined) return coupled;
  for (let i: number = 1; i <= HUMAN_CLEARANCE_ROUNDS; ++i) {
    for (const turn of [i * step, -i * step]) {
      if (!proximal) {
        const rotated: ReturnType<typeof candidate> = candidate(turn, 0) ??
          candidate(0, turn);
        if (rotated !== undefined) return rotated;
      }
      constraints.length = 0;
      rollProbe.clear();
      displacementProbe.clear();
      const moved: ReturnType<typeof candidate> =
        projectPickUpApproach(
          hand.worldPosition,
          radius,
          turn,
          true,
          score,
          coupledTrial,
          playback,
          orientation.free,
        );
      if (moved !== undefined) return moved;
    }
  }
  // A flat or changing active pair can leave the local gradient blocked.
  // Follow the shoulder pole away from the obstacle, bounded by arm reach.
  const away: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    shoulder.worldPosition,
    shown[AutoMovieCoreBoneIndex[obstacle]]!.worldPosition,
  );
  if (AutoMovieCoreVector3.length(away) === 0 || radius <= 0) return undefined;
  const axis: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(away);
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
