import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
  AutoMovieEngineMotionWarp,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineFilmTolerance,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieMotionFrameSample,
  IAutoMovieVector3,
  IAutoMovieMotionHumanWarp,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionWarp,
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieResolvedBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieSeededChainFit,
  IAutoMovieMotionHumanPreparedLimb,
} from "@automovie/interface";
import { humanFrameScope } from "../../authoring/internal/humanFrameScope";
import type { IHumanFrameReader } from "../../authoring/internal/IHumanFrameReader";
import type { IHumanLimbBeneath } from "../../authoring/internal/IHumanLimbBeneath";
import { prepareHumanBeneath } from "../../authoring/internal/prepareHumanBeneath";
import { prepareHumanFrame } from "../../authoring/internal/prepareHumanFrame";
import { prepareHumanLimbBeneath } from "../../authoring/internal/prepareHumanLimbBeneath";
import { prepareHumanNaturalBend } from "../../authoring/internal/prepareHumanNaturalBend";
import type { IHumanLimbKey } from "../../compose/prepared/IHumanLimbKey";
import { placeHumanKeys } from "../../compose/prepared/placeHumanKeys";
import { prepareHumanLimbTrack } from "../../compose/prepared/prepareHumanLimbTrack";
import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareLayPreparedLimb } from "../../perform/internal/prepareLayPreparedLimb";
import { prepareReadPosedLimb } from "../../perform/internal/prepareReadPosedLimb";
import { HumanHand } from "../../posture/internal/HumanHand";
import { prepareAssembleHumanPosture } from "../../posture/internal/prepareAssembleHumanPosture";
import { prepareFitHumanLimb } from "../../posture/internal/prepareFitHumanLimb";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { admitHumanWarpMask } from "./admitHumanWarpMask";
import { admitHumanWarpWindow } from "./admitHumanWarpWindow";
import { HUMAN_WARP_STEP } from "./HUMAN_WARP_STEP";
import type { IHumanWarpMovementReader } from "./IHumanWarpMovementReader";
import { prepareHumanWarpMovement } from "./prepareHumanWarpMovement";

/**
 * How far a frame's axes have turned from where they were as the warp lands, on
 * the posture beneath: none for the world's, the root's, or the shoulder
 * girdle's on the effector's side.
 */
function prepareTurn(
  context: IAutoMovieMotionHumanActionContext,
  frame: "world" | "root" | "shoulder",
  side: AutoMovieHumanSide,
  posture: (t: number) => IAutoMovieMotionHumanPosture,
  time: number,
): (t: number) => IAutoMovieQuaternion {
  if (frame === "world") {
    const still: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
    return (): IAutoMovieQuaternion => still;
  }
  const placed: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieRigidTransform =
    frame === "root"
      ? humanFrameScope.root
      : humanFrameScope.prepareLink(
          context.body,
          side === "left" ? "leftShoulder" : "rightShoulder",
        );
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    placed(posture(time)).rotation,
  );
  return (t: number): IAutoMovieQuaternion =>
    AutoMovieEngineQuaternion.multiply(placed(posture(t)).rotation, inverse);
}

/**
 * How closely an effector warp's hand or foot follows its warped path, metres,
 * and the rounds of refitting it takes at most: where the limb's fit gives way
 * on the hand's or foot's rotation, the end joint is moved again by what the
 * effector still misses, a contraction that gains about a decimal digit a
 * round.
 */
const FIT_TOLERANCE: number = 1e-9;

const FIT_ROUNDS: number = 16;

/** The authored body and input frame at one second of the warp. */
interface IEffectorWarpSample {
  posture: IAutoMovieMotionHumanPosture;
  pose: IAutoMoviePose;
  bones: IAutoMovieResolvedBones;
  frame: IAutoMovieMotionFrameSample | undefined;
  point: IAutoMovieVector3;
}

/** Warp the effector along the target frame while preserving its bound channels. */
export function prepareHumanWarpEffector<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanWarp.IEffector<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const start: number = props.phases.time(props.start);
  const landTime: number = admitHumanWarpWindow(props.phases.time(props.time), start);
  const end: number = props.phases.end;
  const mask: IAutoMovieMotionWarp.IMask | undefined = admitHumanWarpMask(props.mask);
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
      : HumanHand.prepareOffset(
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
      ? AutoMovieEngineMotionWarp.prepareSkew(point, start, landTime, HUMAN_WARP_STEP)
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
    const desired: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      now,
      offset,
    );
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
      const closed: IAutoMovieResolvedBone = posed(
        fitted.pose,
      )[effectorIndex]!;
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
