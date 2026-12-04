import {
  AutoMovieEngineVector3,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineMotionWarp,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineTransform,
  AutoMovieEngineBoneIndex,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanWarp,
  IAutoMovieMotionWarp,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import { humanFrameScope } from "../../authoring/internal/humanFrameScope";
import { prepareHumanBeneath } from "../../authoring/internal/prepareHumanBeneath";
import { prepareHumanFrame } from "../../authoring/internal/prepareHumanFrame";
import type { IHumanLimbKey } from "../../compose/prepared/IHumanLimbKey";
import { prepareHumanLimbTrack } from "../../compose/prepared/prepareHumanLimbTrack";
import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";
import { prepareHumanRootTrack } from "../../compose/prepared/prepareHumanRootTrack";
import { prepareReadPreparedRotation } from "../../perform/internal/prepareReadPreparedRotation";
import { prepareReadPreparedVector } from "../../perform/internal/prepareReadPreparedVector";
import { HUMAN_POSTURE_LIMBS } from "../../posture/internal/HUMAN_POSTURE_LIMBS";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareAssembleHumanPosture } from "../../posture/internal/prepareAssembleHumanPosture";
import { prepareHumanSeededKnots } from "../posture-curves/prepareHumanSeededKnots";
import { admitHumanWarpMask } from "./admitHumanWarpMask";
import { admitHumanWarpWindow } from "./admitHumanWarpWindow";
import { HUMAN_WARP_STEP } from "./HUMAN_WARP_STEP";
import type { IHumanWarpMovementReader } from "./IHumanWarpMovementReader";
import { prepareHumanWarpMovement } from "./prepareHumanWarpMovement";

/**
 * The body carried at a second: its root's frame, the turn about world +Y
 * through it, and the shift after the turn.
 */
interface ICarry {
  root: IAutoMovieRigidTransform;
  turn: IAutoMovieQuaternion;
  shift: IAutoMovieVector3;
}

/** The root and, when a limb rides it, the frames it stood on before moving. */
interface ICarriedSample {
  carry: ICarry;
  position: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  placed?: { pose: IAutoMoviePose; bones: IAutoMovieResolvedBones };
}

/** A key of the carried body. */
interface ICarriedKey extends ICarriedSample {
  type: "stop" | "pass";
  time: number;
}

/**
 * A world point carried with the body: turned about the root and shifted.
 */
function carriedPoint(
  carry: ICarry,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.add(
      carry.root.position,
      AutoMovieEngineQuaternion.rotateVector(
        carry.turn,
        AutoMovieEngineVector3.subtract(point, carry.root.position),
      ),
    ),
    carry.shift,
  );
}

/**
 * A limb the parts beneath hold in the world over a window.
 */
interface IHeldLimb {
  /* The limb. */
  limb: AutoMovieHumanLimb;

  /* The window's first second. */
  start: number;

  /* Its last second. */
  end: number;
}

/**
 * The limbs the parts beneath hold in the world past a window's start: by a
 * limb track that rides no input, or by a posture's goal that rides no bone.
 */
function heldLimbs(
  context: IAutoMovieMotionHumanActionContext,
  start: number,
  end: number,
): IHeldLimb[] {
  return (context.beneath ?? []).flatMap(
    ({ tracks }: IAutoMovieMotionHumanPreparedPart): IHeldLimb[] =>
      tracks.flatMap((track: IAutoMovieMotionHumanPreparedTrack): IHeldLimb[] =>
        track.end <= start || track.start >= end
          ? []
          : track.type === "limb" &&
              track.input === undefined &&
              track.on === undefined
            ? [
                {
                  limb: track.limb,
                  start: track.start,
                  end: track.end,
                },
              ]
            : track.type === "posture"
              ? postureLimbs(track, start, end)
              : [],
      ),
  );
}

/**
 * The limbs a posture beneath holds in the world past a window's start.
 */
function postureLimbs(
  track: IAutoMovieMotionHumanPreparedPosture,
  start: number,
  end: number,
): IHeldLimb[] {
  const goals: IAutoMovieMotionHumanPosture["limbs"] = track.read(
    Math.max(start, track.start),
  ).limbs;
  return HUMAN_POSTURE_LIMBS.filter(
    (limb: AutoMovieHumanLimb): boolean =>
      track.channels.includes(limb) &&
      goals[limb] !== undefined &&
      goals[limb].on === undefined,
  ).map((limb: AutoMovieHumanLimb): IHeldLimb => ({
    limb,
    start: track.start,
    end: Math.min(end, track.end),
  }));
}

/** The root's world frame by the second. */
interface IRootReader {
  at: (t: number) => IAutoMovieRigidTransform;

  /* The seconds of the keys the root track of a second places the body by. */
  times: (t: number) => readonly number[];
}

/** A track that places the body over a window. */
interface IRootTrack {
  track:
    | IAutoMovieMotionHumanPreparedRoot
    | IAutoMovieMotionHumanPreparedPosture;

  /* The root's world frame the track places. */
  read: (t: number) => IAutoMovieRigidTransform;
}

/**
 * The root's world frame: the last track the parts beneath place the body by at
 * the second, a root's, read in its input's frame, or a posture's; the body as
 * it is entered where no part places it then. The action's `end` is read by the
 * track that lasts until it.
 */
function prepareRootAt(
  context: IAutoMovieMotionHumanActionContext,
  end: number,
  beneath: (t: number) => IAutoMovieMotionHumanPosture,
): IRootReader {
  const parts: readonly IAutoMovieMotionHumanPreparedPart[] =
    context.beneath ?? [];
  const inputs: readonly IAutoMovieMotionHumanPreparedInput[] = parts.flatMap(
    (
      part: IAutoMovieMotionHumanPreparedPart,
    ): readonly IAutoMovieMotionHumanPreparedInput[] => part.inputs,
  );
  const entered: IAutoMovieRigidTransform = {
    position: context.entry.posture.root,
    rotation: humanPostureHeading(context.entry.posture),
  };
  const tracks: readonly IRootTrack[] = parts
    .flatMap(
      (
        part: IAutoMovieMotionHumanPreparedPart,
      ): readonly IAutoMovieMotionHumanPreparedTrack[] => part.tracks,
    )
    .flatMap((track: IAutoMovieMotionHumanPreparedTrack): IRootTrack[] => {
      if (track.type === "posture")
        return track.channels.includes("root")
          ? [
              {
                track,
                read: (t: number): IAutoMovieRigidTransform =>
                  humanFrameScope.root(beneath(t)),
              },
            ]
          : [];
      if (track.type !== "root") return [];
      const input: IAutoMovieMotionHumanPreparedInput | undefined =
        track.input === undefined
          ? undefined
          : inputs.find(
              (input: IAutoMovieMotionHumanPreparedInput): boolean =>
                input.name === track.input,
            );
      const root: IAutoMovieMotionHumanPreparedRoot = track;
      const position: (t: number) => IAutoMovieVector3 =
        prepareReadPreparedVector(root.position);
      const rotation: (t: number) => IAutoMovieQuaternion =
        prepareReadPreparedRotation(root.rotation);
      function local(t: number): IAutoMovieRigidTransform {
        return { position: position(t), rotation: rotation(t) };
      }
      if (input === undefined) return [{ track, read: local }];
      const frame: (t: number) => IAutoMovieRigidTransform = prepareHumanFrame(
        context,
        input.target,
      )().at;
      const delay: number = input.delay ?? 0;
      return [
        {
          track,
          read: (t: number): IAutoMovieRigidTransform =>
            AutoMovieEngineRigidTransform.prepareCompose(frame(t - delay))(
              local(t),
            ),
        },
      ];
    });
  // The track that places the body at the action's last instant.
  const closing: IRootTrack | undefined = tracks.reduce(
    (held: IRootTrack | undefined, next: IRootTrack): IRootTrack | undefined =>
      next.track.end >= end ? next : held,
    undefined,
  );
  function last(t: number): IRootTrack | undefined {
    return t >= end
      ? closing
      : tracks.reduce(
          (
            held: IRootTrack | undefined,
            next: IRootTrack,
          ): IRootTrack | undefined =>
            next.track.start <= t && t < next.track.end ? next : held,
          undefined,
        );
  }
  return {
    at: (t: number): IAutoMovieRigidTransform => last(t)?.read(t) ?? entered,
    times: (t: number): readonly number[] => {
      const track: IRootTrack["track"] | undefined = last(t)?.track;
      return track?.type === "root" ? track.position.times : [];
    },
  };
}

/**
 * Prepare the contact windows beneath that bear or are planted as a window
 * opens. Returns whether one pins a limb: its foot or hand, or its lower
 * segment.
 */
function preparePinned(
  parts: readonly IAutoMovieMotionHumanPreparedPart[],
  start: number,
  duration: number,
): (limb: AutoMovieHumanLimb) => boolean {
  const ratio: number = start / duration;
  const held: readonly IAutoMovieMotionHumanPreparedContact[] = parts.flatMap(
    (
      part: IAutoMovieMotionHumanPreparedPart,
    ): readonly IAutoMovieMotionHumanPreparedContact[] =>
      part.contacts.filter(
        (window: IAutoMovieMotionHumanPreparedContact): boolean =>
          window.kind !== "grip" &&
          window.kind !== "strike" &&
          window.start <= ratio &&
          ratio < window.end,
      ),
  );
  return (limb: AutoMovieHumanLimb): boolean => {
    const arm: boolean = limb === "leftArm" || limb === "rightArm";
    const left: boolean = limb === "leftArm" || limb === "leftLeg";
    const end: IAutoMovieMotionHumanPreparedContact["part"] = arm
      ? left
        ? "leftHand"
        : "rightHand"
      : left
        ? "leftFoot"
        : "rightFoot";
    const lower: IAutoMovieMotionHumanPreparedContact["part"] = arm
      ? left
        ? "leftLowerArm"
        : "rightLowerArm"
      : left
        ? "leftLowerLeg"
        : "rightLowerLeg";
    return held.some(
      ({ part }: IAutoMovieMotionHumanPreparedContact): boolean =>
        part === end || part === lower,
    );
  };
}

/** Bind the warped root and the recorded limbs over the authored window. */
export function prepareHumanWarpRoot<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanWarp.IRoot<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const start: number = props.phases.time(props.start);
  const landTime: number = admitHumanWarpWindow(props.phases.time(props.time), start);
  const end: number = props.phases.end;
  const mask: IAutoMovieMotionWarp.IMask | undefined = admitHumanWarpMask(props.mask);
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
      ? AutoMovieEngineMotionWarp.prepareSkew(path, start, landTime, HUMAN_WARP_STEP)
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
  const body = context.body;
  const chains = held.map(({ limb }) => body.chains[limb]!.chain);
  const demand =
    held.length === 0
      ? undefined
      : body.poseResolution.prepareBones(
          chains.flatMap(({ lower, effector }) => [lower, effector]),
        );
  const assemble =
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
