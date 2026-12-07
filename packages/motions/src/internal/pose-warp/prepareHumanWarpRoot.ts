import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionWarp,
  AutoMovieEngineQuaternion,
  AutoMovieEngineTransform,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanWarp,
  IAutoMovieMotionWarp,
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { prepareHumanSeededKnots } from "../posture-curves/prepareHumanSeededKnots";
import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";
import { prepareHumanLimbTrack } from "../prepared-tracks/prepareHumanLimbTrack";
import { prepareHumanRootTrack } from "../prepared-tracks/prepareHumanRootTrack";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import { HUMAN_WARP_STEP } from "./HUMAN_WARP_STEP";
import type { IHumanWarpMovementReader } from "./IHumanWarpMovementReader";
import type { IPrepareHumanWarpRootCarriedKey as ICarriedKey } from "./IPrepareHumanWarpRootCarriedKey";
import type { IPrepareHumanWarpRootCarriedSample as ICarriedSample } from "./IPrepareHumanWarpRootCarriedSample";
import type { IPrepareHumanWarpRootCarry as ICarry } from "./IPrepareHumanWarpRootCarry";
import type { IPrepareHumanWarpRootHeldLimb as IHeldLimb } from "./IPrepareHumanWarpRootHeldLimb";
import type { IPrepareHumanWarpRootRootReader as IRootReader } from "./IPrepareHumanWarpRootRootReader";
import { admitHumanWarpMask } from "./admitHumanWarpMask";
import { admitHumanWarpWindow } from "./admitHumanWarpWindow";
import { prepareHumanWarpMovement } from "./prepareHumanWarpMovement";
import { prepareHumanWarpRootCarriedPoint as carriedPoint } from "./prepareHumanWarpRootCarriedPoint";
import { prepareHumanWarpRootHeldLimbs as heldLimbs } from "./prepareHumanWarpRootHeldLimbs";
import { prepareHumanWarpRootPinned as preparePinned } from "./prepareHumanWarpRootPinned";
import { prepareHumanWarpRootRootAt as prepareRootAt } from "./prepareHumanWarpRootRootAt";

/** Bind the warped root and the recorded limbs over the authored window. */
export function prepareHumanWarpRoot<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanWarp.IRoot<Instant>,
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
  const rate: number = mask?.rotationRate ?? 1;
  const readBeneath: (t: number) => IAutoMovieMotionHumanPosture =
    prepareHumanBeneath(context, end);
  let recent:
    | { time: number; posture: IAutoMovieMotionHumanPosture }
    | undefined;
  function beneath(time: number): IAutoMovieMotionHumanPosture {
    if (recent?.time === time) return recent.posture;
    const posture: IAutoMovieMotionHumanPosture = readBeneath(time);
    recent = { time, posture };
    return posture;
  }
  const placed: IRootReader = prepareRootAt(context, end, beneath);
  function path(t: number): IAutoMovieVector3 {
    return placed.at(t).position;
  }
  const landed: IAutoMovieRigidTransform = placed.at(landTime);
  const landing: IAutoMovieRigidTransform =
    props.point === undefined
      ? landed
      : prepareHumanFrame(context, props.point)(beneath).at(landTime);
  const pivoted: IAutoMovieVector3 | undefined =
    props.point === undefined ? undefined : landed.position;
  const opening: IAutoMovieVector3 = path(start);
  const skew: ((t: number) => number) | undefined =
    mode === "skew"
      ? AutoMovieEngineMotionWarp.prepareSkew(
          path,
          start,
          landTime,
          HUMAN_WARP_STEP,
        )
      : undefined;
  const target: (t: number) => IAutoMovieRigidTransform = prepareHumanFrame(
    context,
    props.target,
  )(beneath).at;
  const targetAtLanding: IAutoMovieRigidTransform = target(landTime);
  const displacement: ReturnType<
    typeof AutoMovieEngineMotionWarp.prepareDisplacement
  > = AutoMovieEngineMotionWarp.prepareDisplacement(mask, pivoted);
  const turning: (t: number) => number =
    AutoMovieEngineMotionWarp.prepareTurn(start, landTime, rate);
  const about: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const moved: IHumanWarpMovementReader = prepareHumanWarpMovement({
    mode,
    opening,
    landing: landed.position,
    skew,
    start,
    end: landTime,
  });
  // The root's turn and shift at a second: the displacement to the target
  // as it is read there, brought in by the mode's share.
  function carry(t: number): ICarry {
    const warp: IAutoMovieMotionWarp.IDisplacement = displacement(
      landing,
      t >= landTime ? targetAtLanding : target(t),
    );
    const root: IAutoMovieRigidTransform = placed.at(t);
    return {
      root,
      turn: about(warp.yaw * turning(t)),
      shift: AutoMovieEngineVector3.subtract(
        moved(root.position, warp.translation, t),
        root.position,
      ),
    };
  }
  const pinned: (limb: AutoMovieHumanLimb) => boolean = preparePinned(
    context.beneath ?? [],
    start,
    end,
  );
  const held: readonly IHeldLimb[] = heldLimbs(context, start, end).filter(
    ({ limb }: IHeldLimb): boolean => !pinned(limb),
  );
  const body: IAutoMovieMotionHumanBody = context.body;
  const chains: readonly IAutoMoviePlantChain[] = held.map(
    ({ limb }: IHeldLimb): IAutoMoviePlantChain => body.chains[limb]!.chain,
  );
  const demand:
    | ReturnType<IAutoMovieMotionHumanBody["poseResolution"]["prepareBones"]>
    | undefined =
    held.length === 0
      ? undefined
      : body.poseResolution.prepareBones(
          chains.flatMap(
            ({ lower, effector }: IAutoMoviePlantChain): AutoMovieHumanoidBone[] => [
              lower,
              effector,
            ],
          ),
        );
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> | undefined =
    demand === undefined ? undefined : prepareAssembleHumanPosture(body);
  const { times, payloads } = prepareHumanSeededKnots<ICarriedSample>({
    start,
    end,
    tolerance: {
      kind: "absolute",
      absolute: AutoMovieEngineFilmTolerance.REFINEMENT,
    },
    requiredTimes: [
      landTime,
      ...placed.times(start),
      ...held.flatMap(({ start, end }) => [start, end]),
    ],
    evaluate(t) {
      const carried: ICarry = carry(t);
      const position: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        carried.root.position,
        carried.shift,
      );
      const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        carried.turn,
        carried.root.rotation,
      );
      const pose: IAutoMoviePose | undefined = assemble?.(beneath(t)).pose;
      return {
        values: [
          position.x,
          position.y,
          position.z,
          rotation.x,
          rotation.y,
          rotation.z,
          rotation.w,
        ],
        payload: {
          carry: carried,
          position,
          rotation,
          ...(pose === undefined
            ? {}
            : {
                placed: {
                  pose: {
                    ...pose,
                    root: AutoMovieEngineTransform.of(position, rotation),
                  },
                  bones: demand!.map(pose),
                },
              }),
        },
      };
    },
  });
  const keys: readonly ICarriedKey[] = times.map(
    (time: number, i: number): ICarriedKey => ({
      type: i === times.length - 1 ? "stop" : "pass",
      time,
      ...payloads[i]!,
    }),
  );
  const limbs: IAutoMovieMotionHumanPreparedLimb[] = held.map(
    (held: IHeldLimb, index: number): IAutoMovieMotionHumanPreparedLimb => {
      const inside: readonly ICarriedKey[] = keys.filter(
        ({ time }: ICarriedKey): boolean =>
          time >= held.start && time <= held.end,
      );
      const { lower, effector } = chains[index]!;
      return prepareHumanLimbTrack({
        start: Math.max(start, held.start),
        end: Math.min(end, held.end),
        body: context.body,
        limb: held.limb,
        keys: inside.map(
          (
            { type, time, carry, placed }: ICarriedKey,
            i: number,
          ): IHumanLimbKey => {
            const { pose, bones } = placed!;
            const joint: IAutoMovieResolvedBone =
              bones[AutoMovieEngineBoneIndex[effector]]!;
            const bend: IAutoMovieResolvedBone =
              bones[AutoMovieEngineBoneIndex[lower]]!;
            return {
              type: i === inside.length - 1 ? "stop" : type,
              time,
              goal: {
                point: carriedPoint(carry, joint.worldPosition),
                rotation: AutoMovieEngineQuaternion.multiply(
                  carry.turn,
                  joint.worldRotation,
                ),
                bend: carriedPoint(carry, bend.worldPosition),
              },
              pose,
            };
          },
        ),
        command: "AutoMovieMotionHumanWarp.root",
        ...(context.work === undefined ? {} : { work: context.work }),
      });
    },
  );
  return prepareHumanPart({
    tracks: [
      prepareHumanRootTrack({
        start,
        end,
        position: keys.map(
          ({
            type,
            time,
            position,
          }: ICarriedKey): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
            type,
            time,
            value: position,
          }),
        ),
        rotation: keys.map(
          ({
            type,
            time,
            rotation,
          }: ICarriedKey): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
            type,
            time,
            value: rotation,
          }),
        ),
      }),
      ...limbs,
    ],
  });
}
