import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionWarp,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanWarp,
  IAutoMovieMotionWarp,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieSeededChainFit,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareFitHumanLimb } from "../arm-pose-planning/prepareFitHumanLimb";
import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { prepareHumanNaturalBend } from "../body-kinematics/prepareHumanNaturalBend";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { prepareLayPreparedLimb } from "../prepared-track-sampling/prepareLayPreparedLimb";
import { prepareReadPosedLimb } from "../prepared-track-sampling/prepareReadPosedLimb";
import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";
import { placeHumanKeys } from "../prepared-tracks/placeHumanKeys";
import { prepareHumanLimbTrack } from "../prepared-tracks/prepareHumanLimbTrack";
import type { IHumanLimbBeneath } from "../reach-placement/IHumanLimbBeneath";
import { prepareHumanLimbBeneath } from "../reach-placement/prepareHumanLimbBeneath";
import type { IHumanFrameReader } from "../reference-frames/IHumanFrameReader";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import { HUMAN_WARP_STEP } from "./HUMAN_WARP_STEP";
import type { IHumanWarpMovementReader } from "./IHumanWarpMovementReader";
import type { IPrepareHumanWarpEffectorSample as IEffectorWarpSample } from "./IPrepareHumanWarpEffectorSample";
import { PREPARE_HUMAN_WARP_EFFECTOR_FIT_ROUNDS as FIT_ROUNDS } from "./PREPARE_HUMAN_WARP_EFFECTOR_FIT_ROUNDS";
import { PREPARE_HUMAN_WARP_EFFECTOR_FIT_TOLERANCE as FIT_TOLERANCE } from "./PREPARE_HUMAN_WARP_EFFECTOR_FIT_TOLERANCE";
import { admitHumanWarpMask } from "./admitHumanWarpMask";
import { admitHumanWarpWindow } from "./admitHumanWarpWindow";
import { prepareHumanWarpEffectorTurn as prepareTurn } from "./prepareHumanWarpEffectorTurn";
import { prepareHumanWarpMovement } from "./prepareHumanWarpMovement";

/** Warp the effector along the target frame while preserving its bound channels. */
export function prepareHumanWarpEffector<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanWarp.IEffector<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const start: number = props.phases.time(props.start);
  const landTime: number = admitHumanWarpWindow(
    props.phases.time(props.time),
    start,
  );
  const end: number = props.phases.end;
  const mask: IAutoMovieMotionWarp.IMask | undefined = admitHumanWarpMask(
    props.mask,
  );
  const mode: IAutoMovieMotionWarp.Mode = props.mode ?? "displace";
  if (props.effector.type !== "hand" && props.effector.type !== "foot")
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "effector",
      value: props.effector,
      reason: `a ${props.effector.type} has no limb goal a warp can move`,
      fix: "warp a hand or a foot, or warp the root with a point",
    });
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const side: AutoMovieHumanSide = props.effector.side;
  const limb: AutoMovieHumanLimb =
    props.effector.type === "foot"
      ? side === "left"
        ? "leftLeg"
        : "rightLeg"
      : side === "left"
        ? "leftArm"
        : "rightArm";
  // The effector's point from the wrist or ankle, in the hand's or foot's
  // own frame.
  const lever: IAutoMovieVector3 =
    props.effector.type === "foot"
      ? context.body.surfaces.sockets[
          `${props.effector.point ?? "sole"}${side === "left" ? "Left" : "Right"}`
        ].point
      : humanHandPrepareOffset(
          context.body,
          side,
          props.effector.surface ?? "palm",
        )().point;
  const beneath: IHumanLimbBeneath | undefined = prepareHumanLimbBeneath(
    context,
    limb,
  )(landTime);
  const input: IAutoMovieMotionHumanPreparedInput | undefined = beneath?.input;
  const readInput: IHumanFrameReader["sample"] | undefined =
    input === undefined
      ? undefined
      : prepareHumanFrame(context, input.target)().sample;
  const delay: number = input?.delay ?? 0;
  const { chain, parent } = body.chains[limb]!;
  const effectorIndex: number = AutoMovieEngineBoneIndex[chain.effector];
  const lowerIndex: number = AutoMovieEngineBoneIndex[chain.lower];
  const parentIndex: number = AutoMovieEngineBoneIndex[parent!];
  const under: (t: number) => IAutoMovieMotionHumanPosture =
    prepareHumanBeneath(context, end);
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(body);
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
    chain.effector,
    chain.lower,
    parent!,
  ]);
  const samples: Map<number, IEffectorWarpSample> = new Map();
  function source(t: number): IEffectorWarpSample {
    const found: IEffectorWarpSample | undefined = samples.get(t);
    if (found !== undefined) return found;
    const posture: IAutoMovieMotionHumanPosture = under(t);
    const pose: IAutoMoviePose = assemble(posture).pose;
    const bones: IAutoMovieResolvedBones = posed(pose);
    const frame: IAutoMovieMotionFrameSample | undefined = readInput?.(
      t - delay,
    );
    const sample: IEffectorWarpSample = {
      posture,
      pose,
      bones,
      frame,
      point: pointOf(bones[effectorIndex]!),
    };
    samples.set(t, sample);
    return sample;
  }
  function pointOf(bone: IAutoMovieResolvedBone): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      bone.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, lever),
    );
  }
  function point(t: number): IAutoMovieVector3 {
    return source(t).point;
  }
  const landing: IAutoMovieVector3 = point(landTime);
  const opening: IAutoMovieVector3 = point(start);
  const skew: ((t: number) => number) | undefined =
    mode === "skew"
      ? AutoMovieEngineMotionWarp.prepareSkew(
          point,
          start,
          landTime,
          HUMAN_WARP_STEP,
        )
      : undefined;
  const target: (t: number) => IAutoMovieRigidTransform = prepareHumanFrame(
    context,
    props.target,
  )().at;
  const targetAtLanding: IAutoMovieRigidTransform = target(landTime);
  const translated: IAutoMovieMotionWarp.IMask = {
    translation: mask?.translation,
    rotation: 0,
  };
  const moved: IHumanWarpMovementReader = prepareHumanWarpMovement({
    mode,
    opening,
    landing,
    skew: undefined,
    start,
    end: landTime,
  });
  const turn: (t: number) => IAutoMovieQuaternion = prepareTurn(
    context,
    props.frame ?? "world",
    side,
    (t: number): IAutoMovieMotionHumanPosture => source(t).posture,
    landTime,
  );
  const displacement: ReturnType<
    typeof AutoMovieEngineMotionWarp.prepareDisplacement
  > = AutoMovieEngineMotionWarp.prepareDisplacement(translated);
  const share: (t: number) => number =
    AutoMovieEngineMotionWarp.prepareShare(start, landTime);
  // The world shift of the effector at a second from where it is then.
  function shift(t: number, now: IAutoMovieVector3): IAutoMovieVector3 {
    const aim: IAutoMovieRigidTransform =
      t >= landTime ? targetAtLanding : target(t);
    const whole: IAutoMovieVector3 = displacement(
      { position: landing, rotation: aim.rotation },
      aim,
    ).translation;
    return mode !== "scale"
      ? AutoMovieEngineVector3.scale(
          AutoMovieEngineQuaternion.rotateVector(turn(t), whole),
          skew?.(t) ?? share(t),
        )
      : AutoMovieEngineVector3.subtract(moved(now, whole, t), now);
  }
  const fit: ReturnType<typeof prepareFitHumanLimb> = prepareFitHumanLimb(
    body,
    limb,
  );
  const readLimb: ReturnType<typeof prepareReadPosedLimb> =
    prepareReadPosedLimb(body, limb);
  const natural: (wrist: IAutoMovieVector3) => IAutoMovieVector3 | null =
    props.effector.type === "hand"
      ? prepareHumanNaturalBend(context, side)
      : (): null => null;
  const keys: Map<number, IHumanLimbKey> = new Map();
  function key(t: number): IHumanLimbKey {
    const found: IHumanLimbKey | undefined = keys.get(t);
    if (found !== undefined) return found;
    const { pose, bones, frame, point: now }: IEffectorWarpSample = source(t);
    const origin: IAutoMovieResolvedBone = bones[effectorIndex]!;
    const offset: IAutoMovieVector3 = shift(t, now);
    const desired: IAutoMovieVector3 = AutoMovieEngineVector3.add(now, offset);
    const relative: (
      world: IAutoMovieRigidTransform,
    ) => IAutoMovieRigidTransform = frame === undefined
      ? (world: IAutoMovieRigidTransform): IAutoMovieRigidTransform => world
      : AutoMovieEngineRigidTransform.prepareRelative(frame.transform);
    const wrist: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      origin.worldPosition,
      offset,
    );
    const moving: boolean = AutoMovieEngineVector3.length(offset) > FIT_TOLERANCE;
    const elbow: IAutoMovieVector3 = bones[lowerIndex]!.worldPosition;
    const bend: IAutoMovieVector3 = moving
      ? (natural(wrist) ?? AutoMovieEngineVector3.add(elbow, offset))
      : elbow;
    const goal: IAutoMovieHumanLimbGoal & { rotation: IAutoMovieQuaternion } = {
      point: wrist,
      bend,
      rotation: origin.worldRotation,
    };
    const closed: NonNullable<IHumanLimbKey["fitted"]> = moving
      ? followed(t, pose, goal, desired, relative)
      : unchanged(pose, bones[parentIndex]!, relative);
    const local: IAutoMovieRigidTransform = closed.wrist!;
    const measured: IHumanLimbKey = {
      type:
        t === end || ((context.beneath?.length ?? 0) === 0 && t === start)
          ? "stop"
          : "pass",
      time: t,
      pose,
      goal: {
        point: local.position,
        rotation: local.rotation,
        bend: frame === undefined
          ? bend
          : AutoMovieEngineRigidTransform.prepareLocalPoint(frame.transform)(
              bend,
            ),
      },
      fitted: closed,
      ...(frame === undefined ? {} : { frame: frame.transform }),
    };
    keys.set(t, measured);
    return measured;
  }

  function unchanged(
    pose: IAutoMoviePose,
    joint: IAutoMovieResolvedBone,
    relative: (world: IAutoMovieRigidTransform) => IAutoMovieRigidTransform,
  ): NonNullable<IHumanLimbKey["fitted"]> {
    const placed: ReturnType<typeof readLimb> = readLimb(
      { position: joint.worldPosition, rotation: joint.worldRotation },
      pose,
    );
    return {
      swivel: (placed.swivel * 180) / Math.PI,
      twist: (placed.twist * 180) / Math.PI,
      wrist: relative(placed),
    };
  }

  // Re-aim the wrist when an admitted limb pose cannot take the authored
  // turn. Keep the landing precise and reserve half the film tolerance for
  // interpolation elsewhere.
  function followed(
    t: number,
    pose: IAutoMoviePose,
    goal: IAutoMovieHumanLimbGoal & { rotation: IAutoMovieQuaternion },
    desired: IAutoMovieVector3,
    relative: (world: IAutoMovieRigidTransform) => IAutoMovieRigidTransform,
  ): NonNullable<IHumanLimbKey["fitted"]> {
    const tolerance: number = t === landTime
      ? FIT_TOLERANCE
      : AutoMovieEngineFilmTolerance.REFINEMENT / 2;
    let next: IAutoMovieHumanLimbGoal & { rotation: IAutoMovieQuaternion } =
      goal;
    let error: number = Infinity;
    for (let i: number = 0; i < FIT_ROUNDS; ++i) {
      context.work?.({
        kind: "fit",
        operation: "fitHumanLimb",
        command: "AutoMovieMotionHumanWarp.effector",
      });
      const fitted: IAutoMovieSeededChainFit = fit(pose, next, []);
      const closed: IAutoMovieResolvedBone = posed(fitted.pose)[effectorIndex]!;
      const miss: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        desired,
        pointOf(closed),
      );
      error = AutoMovieEngineVector3.length(miss);
      if (fitted.seed === null) break;
      if (error <= tolerance)
        return {
          ...fitted.seed,
          wrist: relative({
            position: closed.worldPosition,
            rotation: closed.worldRotation,
          }),
        };
      next = {
        ...next,
        point: AutoMovieEngineVector3.add(next.point, miss),
        bend: AutoMovieEngineVector3.add(next.bend, miss),
      };
    }
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "target",
      value: desired,
      reason: `the ${props.effector.type} cannot follow its warped path at ${t} s: it misses by ${error} m`,
      fix: "warp to a target the limb can reach with its hand or foot turned as authored",
    });
  }

  let placed: IAutoMovieMotionHumanPreparedLimb | undefined;
  placeHumanKeys({
    times: [...new Set([start, landTime, end, ...(beneath?.track?.position.times ?? [])])]
      .filter((t: number): boolean => start <= t && t <= end)
      .sort((a: number, b: number): number => a - b),
    error(times: readonly number[]): (t: number) => number {
      placed = prepareHumanLimbTrack({
        start,
        end,
        body,
        limb,
        ...(input === undefined ? {} : { input: input.name }),
        keys: times.map(key),
        command: "AutoMovieMotionHumanWarp.effector",
        ...(context.work === undefined ? {} : { work: context.work }),
      });
      const lay: ReturnType<typeof prepareLayPreparedLimb> =
        prepareLayPreparedLimb(body, input === undefined ? placed : { ...placed, source: 0 });
      return (t: number): number => {
        const { posture, frame, point: now }: IEffectorWarpSample = source(t);
        const desired: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          now,
          shift(t, now),
        );
        const read: IAutoMovieMotionHumanPosture = lay(
          t,
          frame === undefined ? [] : [frame],
          posture,
        );
        const displayed: IAutoMovieVector3 = pointOf(
          posed(assemble(read).pose)[effectorIndex]!,
        );
        return AutoMovieEngineVector3.distance(desired, displayed) /
          AutoMovieEngineFilmTolerance.REFINEMENT;
      };
    },
  });
  return prepareHumanPart({
    tracks: [placed!],
    inputs: input === undefined ? [] : [input],
  });
}
