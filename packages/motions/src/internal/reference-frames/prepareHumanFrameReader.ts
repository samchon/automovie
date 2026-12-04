import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionFrame,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineSweepRotation,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieBodyMeasure,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetPlace,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_TARGET_DEFAULTS } from "../../compose/internal/HUMAN_TARGET_DEFAULTS";
import {
  prepareHumanTargetFallback,
} from "../../compose/internal/prepareHumanTargetFallback";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import {
  prepareHumanCollidersCast,
} from "../collider-distance/prepareHumanCollidersCast";
import { prepareOmitHumanLimbs } from "../../posture/internal/prepareOmitHumanLimbs";
import {
  AutoMovieMotionHumanDefaults,
} from "../../authoring/AutoMovieMotionHumanDefaults";
import {
  HUMAN_BEHIND_HEAD_OUTSIDE,
} from "../../authoring/internal/HUMAN_BEHIND_HEAD_OUTSIDE";
import type { HumanFrameBefore } from "../../authoring/internal/HumanFrameBefore";
import type { HumanFrameDelay } from "../../authoring/internal/HumanFrameDelay";
import type { HumanPostureAt } from "../../authoring/internal/HumanPostureAt";
import type {
  IHumanBehindHeadRay,
} from "../../authoring/internal/IHumanBehindHeadRay";
import type { IHumanFrameSolves } from "./IHumanFrameSolves";
import type { IPreparedHumanFrameReader } from "./IPreparedHumanFrameReader";
import { frameHumanSurface } from "../../authoring/internal/frameHumanSurface";
import * as humanFrameScope from "./humanFrameScope";
import {
  prepareFingersHumanBehindHead,
} from "../../authoring/internal/prepareFingersHumanBehindHead";
import {
  prepareFirstHumanBinding,
} from "../../authoring/internal/prepareFirstHumanBinding";
import { prepareHumanFramePosture } from "./prepareHumanFramePosture";
import { prepareHumanFrameScope } from "./prepareHumanFrameScope";
import { prepareHumanLapFrame } from "./prepareHumanLapFrame";
import {
  prepareHumanPresentedFrame,
} from "../../authoring/internal/prepareHumanPresentedFrame";
import { preparePointHumanLink } from "../../authoring/internal/preparePointHumanLink";
import {
  prepareRayHumanBehindHead,
} from "../../authoring/internal/prepareRayHumanBehindHead";
import {
  solveHumanCarryAbduction,
} from "../../authoring/internal/solveHumanCarryAbduction";
import { solveHumanFramePlaces } from "./solveHumanFramePlaces";
import {
  squareHumanFrameVector,
} from "../../authoring/internal/squareHumanFrameVector";
import type { IEntityStage } from "./IEntityStage";
import type { IEntityBinding } from "./IEntityBinding";
import type { IEntityReader } from "./IEntityReader";
import { prepareFrameTargetTransform } from "./prepareFrameTargetTransform";
import { readWorldFrameTarget } from "./readWorldFrameTarget";
import { prepareStillFrameTarget } from "./prepareStillFrameTarget";
import { NOWHERE } from "./NOWHERE";
import { prepareSurfacePatchAim } from "./prepareSurfacePatchAim";
import { prepareWornFrameTarget } from "./prepareWornFrameTarget";
import { readHeldFrameTarget } from "./readHeldFrameTarget";
import { prepareOffsetFrameTarget } from "./prepareOffsetFrameTarget";
import { prepareMirrorFrameTarget } from "./prepareMirrorFrameTarget";
import { prepareTurnFrameTarget } from "./prepareTurnFrameTarget";
import { prepareSurfacePatchFrameTarget } from "./prepareSurfacePatchFrameTarget";
import { prepareBetweenFrameTarget } from "./prepareBetweenFrameTarget";
import { prepareAimedFrameTarget } from "./prepareAimedFrameTarget";
import { readRingFrameTargetOffset } from "./readRingFrameTargetOffset";

/**
 * Bind an authored target for reads at action seconds.
 * The reader adds the action offset before asking its entity readers.
 * A reaction delay applies to another performer's displayed pose.
 */
export function prepareHumanFrameReader(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
  delay?: HumanFrameDelay,
): (before?: HumanFrameBefore) => IPreparedHumanFrameReader {
  const solves: IHumanFrameSolves = solveHumanFramePlaces(context, target);
  const entity: IEntityStage = prepareEntity(context, target, solves);
  const scoped: ReturnType<typeof prepareHumanFrameScope> =
    prepareHumanFrameScope(context, delay);
  const offset: number = context.offset;
  return (before?: HumanFrameBefore): IPreparedHumanFrameReader => {
    const supplied = scoped(before);
    const providers = new Map<
      string,
      AutoMovieEngineMotionFrame.IReader<HumanPostureAt>
    >();
    const scope: AutoMovieEngineMotionFrame.IScope<HumanPostureAt> = {
      actor: supplied.actor,
      reader: (
        subject: string,
      ): AutoMovieEngineMotionFrame.IReader<HumanPostureAt> => {
        const known = providers.get(subject);
        if (known !== undefined) return known;
        const bound = supplied.reader(subject);
        providers.set(subject, bound);
        return bound;
      },
    };
    const read: IEntityReader = entity({ before, scope, delay: delay ?? 0 });
    const at = prepareFirstHumanBinding(() => prepareFrameTargetTransform(scope, read));
    const sample = prepareFirstHumanBinding(() => {
      const motion = AutoMovieEngineMotionFrame.prepareSample(scope, read.shape);
      return motion(read.fixed ?? read.at);
    });
    return {
      at: (t: number, input?: HumanPostureAt): IAutoMovieRigidTransform =>
        at()(offset + t, input),
      sample: (t: number, input?: HumanPostureAt): IAutoMovieMotionFrameSample =>
        sample()(offset + t, input),
    };
  };
}

/*
 * A frame target as one the engine reads at a film second: a place, a surface,
 * a held prop and a worn prop resolved, an offset's base and a mirror's two
 * frames resolved in turn.
 */
function prepareEntity(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
  solves: IHumanFrameSolves,
): IEntityStage {
  switch (target.type) {
    case "world":
    case "root":
    case "site":
    case "link":
    case "segment":
      return prepareStillFrameTarget(target);
    case "offset": {
      const of: IEntityStage = prepareEntity(context, target.of, solves.of!);
      return prepareOffsetFrameTarget(target, of);
    }
    case "surfacePatch": {
      const of: IEntityStage =
        "kind" in target.of
          ? prepareSurfacePatchAim(context, target.of)
          : prepareEntity(context, target.of, solves.of!);
      const placement = target.placement;
      const toward: IEntityStage | undefined =
        placement.type === "nearest"
          ? prepareEntity(context, placement.toward, solves.toward!)
          : undefined;
      return prepareSurfacePatchFrameTarget(placement, of, toward);
    }
    case "mirror": {
      const of: IEntityStage = prepareEntity(context, target.of, solves.of!);
      const plane: IEntityStage = prepareEntity(
        context,
        target.plane,
        solves.plane!,
      );
      return prepareMirrorFrameTarget(target, of, plane);
    }
    case "turn": {
      const of: IEntityStage = prepareEntity(context, target.of, solves.of!);
      const from: IEntityStage = prepareEntity(
        context,
        target.from,
        solves.from!,
      );
      const to: IEntityStage = prepareEntity(context, target.to, solves.to!);
      return prepareTurnFrameTarget(target, of, from, to);
    }
    case "ring": {
      return prepareEntity(context, readRingFrameTargetOffset(context, target), solves);
    }
    case "between": {
      const share: number = AutoMovieMotionHumanRefusal.Bound.within(
        "target.share",
        target.share ?? 0.5,
        0,
        1,
      );
      const a: IEntityStage = prepareEntity(context, target.a, solves.a!);
      const b: IEntityStage = prepareEntity(context, target.b, solves.b!);
      return prepareBetweenFrameTarget(context.subject, target, share, a, b);
    }
    case "aimed": {
      const at: IEntityStage = prepareEntity(context, target.at, solves.at!);
      const toward: IEntityStage = prepareEntity(
        context,
        target.toward,
        solves.toward!,
      );
      const roll: IEntityStage = prepareEntity(
        context,
        target.roll,
        solves.roll!,
      );
      return prepareAimedFrameTarget(target, at, toward, roll);
    }
    case "place":
      return preparePlace(context, target, solves);
    case "surface":
      // The ground plane under the point, its +Y up. A deck or terrain a
      // support declares joins with the support reader.
      return prepareStillFrameTarget({
        type: "world",
        transform: {
          position: { x: target.under.x, y: 0, z: target.under.z },
          rotation: AutoMovieEngineQuaternion.identity(),
        },
      });
    case "held":
      return (): IEntityReader => prepareStillFrameTarget(readHeldFrameTarget(context, target.prop))();
    case "worn":
      return (binding: IEntityBinding): IEntityReader => prepareWornFrameTarget(context, target)(
        binding,
      );
  }
}

/*
 * A default place, taken in the performer's floor frame at its entry: the
 * place's point and normal (`humanTargetFallback`), +X the
 * performer's left made orthogonal to the normal. A side moves a place that
 * states no lateral offset before that shoulder.
 */
function preparePlace(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTargetPlace,
  solves: IHumanFrameSolves,
): IEntityStage {
  if (target.name === "lap")
    return (binding: IEntityBinding): IEntityReader =>
      readWorldFrameTarget(prepareHumanLapFrame(context, target.entity, binding));
  if (target.name === "presented") {
    const refusal: AutoMovieMotionHumanRefusal | undefined = refuseSide(target);
    if (refusal !== undefined)
      return (): IEntityReader => {
      throw refusal;
    };
    return prepareStillFrameTarget({
      type: "offset",
      of: { type: "root" },
      transform: prepareHumanPresentedFrame(context, target.side!),
    });
  }
  if (target.name === "boxCarry") {
    if (target.side !== undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "target.side",
        value: target.side,
        reason: "a boxCarry place is centred on both carry sockets",
        fix: "omit the side",
      });
    if (target.limb === "leg") throw refusePlaceLeg(target);
    return preparePosedPlace(context, prepareBoxCarry(context));
  }
  if (target.name === "shoulder" || target.name === "hipSeat") {
    const refusal: AutoMovieMotionHumanRefusal | undefined = refuseSide(target);
    if (refusal !== undefined)
      return (): IEntityReader => {
      throw refusal;
    };
    const side: AutoMovieHumanSide = target.side!;
    return preparePosedPlace(
      context,
      target.name === "shoulder"
        ? prepareShoulder(context, side)
        : prepareHipSeat(context, side),
    );
  }
  if (
    target.name === "carry" ||
    target.name === "hang" ||
    target.name === "clasp" ||
    target.name === "behindHead" ||
    target.name === "chinOnFists" ||
    target.name === "aboveKnee"
  ) {
    // A place on the performer's own body rides it: read on the posture so
    // far at the second, and returned on the root, so the frame's motion is
    // the body's.
    const refusal: AutoMovieMotionHumanRefusal | undefined =
      refuseSide(target);
    if (refusal !== undefined)
      return (): IEntityReader => {
      throw refusal;
    };
    const side: AutoMovieHumanSide = target.side!;
    const frame: (
      posture: IAutoMovieMotionHumanPosture,
    ) => IAutoMovieRigidTransform =
      target.name === "clasp"
        ? prepareClasp(context, side)
        : target.name === "behindHead"
          ? prepareBehindHead(context, side, solves.behindHead!)
          : target.name === "chinOnFists"
            ? prepareChinOnFists(context, side)
            : target.name === "aboveKnee"
              ? prepareAboveKnee(context, side, target.normal ?? "surface")
              : prepareLimbPlace(
                  context,
                  target.name,
                  side,
                  target.limb ?? "arm",
                  solves.carry ?? 0,
                );
    const offset: number = context.offset;
    return (binding: IEntityBinding): IEntityReader => {
      const read = prepareHumanFramePosture(context, binding.before);
      return {
        shape: { type: "offset", of: { type: "root" }, transform: NOWHERE },
        at: (
          film: number,
          input?: HumanPostureAt,
        ): IAutoMovieMotionFrameTarget.IEntity => {
          const posture: IAutoMovieMotionHumanPosture = read(
            film - offset,
            input,
          );
          return {
            type: "offset",
            of: { type: "root" },
            transform: AutoMovieEngineRigidTransform.prepareRelative(
              humanFrameScope.root(posture),
            )(frame(posture)),
          };
        },
      };
    };
  }
  const defaults: IAutoMovieMotionHumanTarget.IDefault =
    HUMAN_TARGET_DEFAULTS[target.name];
  const side: AutoMovieHumanSide | undefined = target.side;
  const shifted: IAutoMovieMotionHumanTarget.IDefault =
    side === undefined || defaults.lateral !== undefined
      ? defaults
      : { ...defaults, lateral: side === "left" ? 1 : -1 };
  const placed: IAutoMovieMotionHumanTarget.IPlace = prepareHumanTargetFallback(
    context.body,
    shifted,
  )(context.entry.posture);
  const y: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(placed.normal);
  const left: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      context.entry.posture.yaw,
    ),
    { x: 1, y: 0, z: 0 },
  );
  const x: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      left,
      AutoMovieEngineVector3.scale(y, AutoMovieEngineVector3.dot(left, y)),
    ),
  );
  const z: IAutoMovieVector3 = AutoMovieEngineVector3.cross(x, y);
  const out: number[] = [0, 0, 0, 1];
  AutoMovieEngineSweepRotation.fromBasis(
    [x.x, x.y, x.z, y.x, y.y, y.z, z.x, z.y, z.z],
    0,
    3,
    6,
    out,
    0,
  );
  return prepareStillFrameTarget({
    type: "world",
    transform: {
      position: placed.point,
      rotation: { x: out[0]!, y: out[1]!, z: out[2]!, w: out[3]! },
    },
  });
}

/* Read the displayed posture on the action clock before deriving its frame. */
function preparePosedPlace(
  context: IAutoMovieMotionHumanActionContext,
  frame: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform,
): IEntityStage {
  const offset: number = context.offset;
  return (binding: IEntityBinding): IEntityReader => {
    const read = prepareHumanFramePosture(context, binding.before);
    return readWorldFrameTarget((film, input) => frame(read(film - offset, input)));
  };
}

/* The shoulder joint follows the upper arm origin while its axes follow the chest. */
function prepareShoulder(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
  const arm = side === "left" ? "leftUpperArm" : "rightUpperArm";
  const posed = humanFrameScope.preparePosed(context.body, [arm, "chest"]);
  const index = AutoMovieEngineBoneIndex[arm];
  return (posture) => {
    const bones = posed(posture);
    return {
      position: bones[index]!.worldPosition,
      rotation: bones[AutoMovieEngineBoneIndex.chest]!.worldRotation,
    };
  };
}

/* The pelvis's upper outer support point follows the hips, with chest axes. */
function prepareHipSeat(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
  const body: IAutoMovieMotionHumanBody = context.body;
  // Equal upward and outward components select an upper outer support
  // point as the crest proxy (Godot 8bcb7986, godot_shape_3d.cpp, get_support).
  const outward: IAutoMovieVector3 = {
    x: side === "left" ? 1 : -1,
    y: 1,
    z: 0,
  };
  let point: IAutoMovieVector3 | undefined;
  let reach: number = -Infinity;
  for (const segment of body.colliders.segments) {
    if (segment.bone !== "hips") continue;
    const pose: IAutoMovieRigidTransform = {
      position: segment.offset,
      rotation: segment.rotation,
    };
    const direction: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(pose.rotation),
      outward,
    );
    for (const shape of segment.shapes) {
      const candidate: IAutoMovieVector3 =
        AutoMovieEnginePhysics.preparePhysicalShapeSurfaceAnchor(shape)(
          pose,
          direction,
        ).point;
      const support: number = AutoMovieEngineVector3.dot(candidate, outward);
      if (support > reach) {
        point = candidate;
        reach = support;
      }
    }
  }
  if (point === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "target.name",
      value: "hipSeat",
      reason: "the body has no pelvis collider to support the seat",
      fix: "use a body with a pelvis collider or name a supported site",
    });
  const local: IAutoMovieVector3 = point;
  const posed: ReturnType<typeof humanFrameScope.preparePosed> =
    humanFrameScope.preparePosed(body, ["hips", "chest"]);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform => {
    const bones: IAutoMovieResolvedBones = posed(posture);
    const hips: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex.hips]!;
    return {
      position: AutoMovieEngineVector3.add(
        hips.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(hips.worldRotation, local),
      ),
      rotation: bones[AutoMovieEngineBoneIndex.chest]!.worldRotation,
    };
  };
}

/* Both carry grips and the chest use one posed bone demand. */
function prepareBoxCarry(
  context: IAutoMovieMotionHumanActionContext,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
  const body: IAutoMovieMotionHumanBody = context.body;
  const elbow: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "carry.elbow",
  }).value;
  const carried: IAutoMovieMotionHumanPosture["joints"] = {
    ...limbPlaceJoints(
      "left", "arm", solveHumanCarryAbduction(body, "left", elbow), elbow,
    ),
    ...limbPlaceJoints(
      "right", "arm", solveHumanCarryAbduction(body, "right", elbow), elbow,
    ),
  };
  const { gripLeft, gripRight } = body.surfaces.sockets;
  const posed: ReturnType<typeof humanFrameScope.preparePosed> =
    humanFrameScope.preparePosed(body, [
      gripLeft.bone,
      gripRight.bone,
      "chest",
    ]);
  const left: number = AutoMovieEngineBoneIndex[gripLeft.bone];
  const right: number = AutoMovieEngineBoneIndex[gripRight.bone];
  const omit: ReturnType<typeof prepareOmitHumanLimbs> =
    prepareOmitHumanLimbs(["leftArm", "rightArm"]);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform => {
    const bones: IAutoMovieResolvedBones = posed({
      ...posture,
      joints: { ...posture.joints, ...carried },
      limbs: omit(posture.limbs),
    });
    const l: IAutoMovieResolvedBone = bones[left]!;
    const r: IAutoMovieResolvedBone = bones[right]!;
    // Godot 8bcb7986, transform_3d.cpp, interpolates the origin independently.
    return {
      position: AutoMovieEngineVector3.prepareLerp(
        AutoMovieEngineVector3.add(
          l.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(l.worldRotation, gripLeft.point),
        ),
        AutoMovieEngineVector3.add(
          r.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(r.worldRotation, gripRight.point),
        ),
      )(0.5),
      rotation: bones[AutoMovieEngineBoneIndex.chest]!.worldRotation,
    };
  };
}

/* A sided body place needs a side. Only a hang accepts a leg. */
function refuseSide(
  target: IAutoMovieMotionFrameTargetPlace,
): AutoMovieMotionHumanRefusal | undefined {
  if (target.side === undefined)
    return new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "target.side",
      value: target.name,
      reason: `a ${target.name} place is taken by one limb`,
      fix: "name the side of the hand or foot it is taken for",
    });
  if (target.limb === "leg" && target.name !== "hang")
    return refusePlaceLeg(target);
  return undefined;
}

/* A leg can use only the hanging place. */
function refusePlaceLeg(
  target: IAutoMovieMotionFrameTargetPlace,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "target.limb",
    value: "leg",
    reason: `only a hang place accepts a leg, but the place is ${target.name}`,
    fix: "omit the limb, or use a hang for the leg",
  });
}

/*
 * A limb's own place: the posture so far with that limb hanging from its
 * shoulder or hip (the elbow flexed `carry.elbow` for a carry, the arm
 * straight for a hang, the knee flexed `hang.knee` for a hanging leg), read
 * at the hand's grip socket or the foot's sole socket.
 */
function prepareLimbPlace(
  context: IAutoMovieMotionHumanActionContext,
  name: "carry" | "hang",
  side: AutoMovieHumanSide,
  limb: "arm" | "leg",
  carried: number,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
  const flexion: number =
    limb === "leg"
      ? (AutoMovieMotionHumanDefaults.value(context, { key: "hang.knee" })
          .value as number)
      : name === "carry"
        ? (AutoMovieMotionHumanDefaults.value(context, { key: "carry.elbow" })
            .value as number)
        : 0;
  // A straight hanging arm is abducted just enough that its hand clears the
  // thigh: the wrist's line, half the closed hand's depth (taken as half the
  // hand's breadth, the thumb curled over the fingers toward the thigh) in
  // from the hand's inner side, lies beside the thigh's outer surface (the
  // hip joint's half width plus the thigh's radius), reached from the
  // shoulder's half width over the arm's length; shoulders wider than that
  // hang it plumb. A carrying arm is abducted by the least that keeps its
  // forearm clear of the trunk (`solveHumanCarryAbduction`, solved by the
  // command and passed as `carried`): hung plumb, its bent
  // forearm runs through the waist.
  const m: IAutoMovieMotionHumanActionContext["body"]["measure"] =
    context.body.measure;
  const out: number =
    name === "hang" && limb === "arm"
      ? m.hipHalfWidth + m.thighRadius + m.handBreadth / 2 - m.shoulderHalfWidth
      : 0;
  const abduction: number =
    name === "hang"
      ? (Math.asin(Math.min(1, Math.max(0, out) / (m.upperArm + m.forearm))) *
          180) /
        Math.PI
      : limb === "arm"
        ? carried
        : 0;
  const left: boolean = side === "left";
  const hung: IAutoMovieMotionHumanPosture["joints"] =
    limbPlaceJoints(side, limb, abduction, flexion);
  const omitted: AutoMovieHumanLimb[] = [
    limb === "arm"
      ? left
        ? "leftArm"
        : "rightArm"
      : left
        ? "leftLeg"
        : "rightLeg",
  ];
  const site: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieRigidTransform = humanFrameScope.prepareSite(
    context.body,
    limb === "arm"
      ? left
        ? "gripLeft"
        : "gripRight"
      : left
        ? "soleLeft"
        : "soleRight",
  );
  const omit: ReturnType<typeof prepareOmitHumanLimbs> =
    prepareOmitHumanLimbs(omitted);
  // The limb hangs by its joints alone: its goal, if the posture holds one,
  // is dropped.
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform =>
    site({
      ...posture,
      joints: { ...posture.joints, ...hung },
      limbs: omit(posture.limbs),
    });
}

/* Joint settings for a neutral carrying or hanging limb. */
function limbPlaceJoints(
  side: AutoMovieHumanSide,
  limb: "arm" | "leg",
  abduction: number,
  flexion: number,
): IAutoMovieMotionHumanPosture["joints"] {
  const left: boolean = side === "left";
  const upper: readonly [number, number, number] =
    limb === "arm" ? [0, abduction, 0] : [0, 0, 0];
  const lower: readonly [number, number, number] = [flexion, 0, 0];
  const end: readonly [number, number, number] = [0, 0, 0];
  return limb === "arm"
    ? left
      ? { leftUpperArm: upper, leftLowerArm: lower, leftHand: end }
      : { rightUpperArm: upper, rightLowerArm: lower, rightHand: end }
    : left
      ? { leftUpperLeg: upper, leftLowerLeg: lower, leftFoot: end }
      : { rightUpperLeg: upper, rightLowerLeg: lower, rightFoot: end };
}

/*
 * A flat clasp before the body on the posture so far, the right hand over the
 * left: the left hand's dorsum, halfway down from the sternum to the waist and
 * the forearm and half a hand ahead of the sternum less half the chest's depth
 * (forearms level ahead of upper arms hanging at the trunk's sides), its +Y
 * up and +Z ahead, for the right palm; for the left hand, its own palm's place
 * one wrist thickness (two forearm radii) below, its +Y down.
 */
function prepareClasp(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
  const m: IAutoMovieBodyMeasure = context.body.measure;
  const breast: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieRigidTransform = humanFrameScope.prepareSite(
    context.body,
    "sternum",
  );
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  // The right hand lies over the left: its place is the left's dorsum, and
  // the left's is its own palm beneath.
  const upper: boolean = side === "right";
  const y: IAutoMovieVector3 = upper ? up : { x: 0, y: -1, z: 0 };
  const reach: number = m.forearm + m.hand / 2 - m.chestDepth / 2;
  const lowered: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    up,
    -(m.chestHeight - m.waistHeight) / 2,
  );
  const wrist: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    up,
    2 * m.forearmRadius,
  );
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform => {
    const sternum: IAutoMovieRigidTransform = breast(posture);
    const outward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      sternum.rotation,
      { x: 0, y: 1, z: 0 },
    );
    const ahead: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
      x: outward.x,
      y: 0,
      z: outward.z,
    });
    const dorsum: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(
        sternum.position,
        AutoMovieEngineVector3.scale(ahead, reach),
      ),
      lowered,
    );
    const position: IAutoMovieVector3 = upper
      ? dorsum
      : AutoMovieEngineVector3.subtract(dorsum, wrist);
    return frameHumanSurface(position, y, ahead);
  };
}

/*
 * Where a palm lies on the back of the head beside the midline, on the
 * posture so far: the head's own colliders met by a ray toward the head's
 * centre (the `headBack` region's point moved the body's head radius in along
 * its normal), from behind it turned toward that side about the head's
 * vertical by `turn` (`solveHumanBehindHeadTurn`, solved by the command); +Y the colliders' outward
 * normal there, +Z the direction the fingers lie, toward the midline round the
 * head and up by the nape share `prepareFingersHumanBehindHead` takes, square to +Y. The turn is the least that leaves a
 * flat hand laid there short of the midline, so two hands laid there have
 * their fingertips meet at the midline and never reach into each other, and
 * each palm touches the head. The pre-migration rest law spaced the palms the
 * same way, by the hand's reach toward the midline (`restGoals.ts` at
 * 17f76734a^, case `behindHead`), but along a straight ray that passes beside
 * a head narrower than that reach.
 */
function prepareBehindHead(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  turn: number,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
  const body: IAutoMovieMotionHumanBody = context.body;
  const region: IAutoMovieHumanoidSurfaces.IFrame = humanFrameScope.surface(
    body,
    "headBack",
  );
  const back: (bone: IAutoMovieResolvedBone) => IAutoMovieRigidTransform =
    humanFrameScope.prepareSurfaced(region);
  const posed: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieResolvedBones = humanFrameScope.preparePosed(
    body,
    region.bone === "head" ? ["head"] : [region.bone, "head"],
  );
  const regionIndex: number = AutoMovieEngineBoneIndex[region.bone];
  const headIndex: number = AutoMovieEngineBoneIndex.head;
  const only: (bones: IAutoMovieResolvedBones) => IAutoMovieResolvedBones =
    humanFrameScope.prepareOnly([headIndex]);
  const cast: (
    back: IAutoMovieVector3,
    outward: IAutoMovieVector3,
    across: IAutoMovieVector3,
  ) => (cosine: number, sine: number) => IHumanBehindHeadRay =
    prepareRayHumanBehindHead(body.measure.headRadius, side);
  const colliders: ReturnType<typeof prepareHumanCollidersCast> =
    prepareHumanCollidersCast(body);
  const cosine: number = Math.cos(turn);
  const sine: number = Math.sin(turn);
  const fingers: (
    head: IAutoMovieResolvedBone["worldRotation"],
  ) => (normal: IAutoMovieVector3) => IAutoMovieVector3 =
    prepareFingersHumanBehindHead(side);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform => {
    const bones: IAutoMovieResolvedBones = posed(posture);
    const nape: IAutoMovieRigidTransform = back(bones[regionIndex]!);
    const head: IAutoMovieResolvedBone = bones[headIndex]!;
    const ray: IHumanBehindHeadRay = cast(
      nape.position,
      AutoMovieEngineQuaternion.rotateVector(nape.rotation, {
        x: 0,
        y: 1,
        z: 0,
      }),
      AutoMovieEngineQuaternion.rotateVector(head.worldRotation, {
        x: 1,
        y: 0,
        z: 0,
      }),
    )(cosine, sine);
    const found: IAutoMovieMotionHumanColliders.IHit | undefined = colliders(
      only(bones),
    )(ray.from, ray.direction, 2 * HUMAN_BEHIND_HEAD_OUTSIDE);
    if (found === undefined)
      throw new Error(
        "The body's head has no colliders behind it to lay a palm on",
      );
    const y: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(found.normal);
    return frameHumanSurface(found.point, y, fingers(head.worldRotation)(y));
  };
}

/*
 * Fists stacked one hand breadth apart under the chin, on the posture so far:
 * for the upper (right) fist the `chin` region, +Y its outward normal; for the
 * lower (left) fist the point one hand breadth straight below it, +Y down.
 * +Z is the body's heading made square to +Y.
 */
function prepareChinOnFists(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
  const site: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieRigidTransform = humanFrameScope.prepareSite(
    context.body,
    "chin",
  );
  const down: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
  const upper: boolean = side === "right";
  const breadth: number = context.body.measure.handBreadth;
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform => {
    const chin: IAutoMovieRigidTransform = site(posture);
    const heading: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      humanFrameScope.root(posture).rotation,
      { x: 0, y: 0, z: 1 },
    );
    const y: IAutoMovieVector3 = upper
      ? AutoMovieEngineVector3.normalize(
          AutoMovieEngineQuaternion.rotateVector(chin.rotation, {
            x: 0,
            y: 1,
            z: 0,
          }),
        )
      : down;
    const position: IAutoMovieVector3 = upper
      ? chin.position
      : AutoMovieEngineVector3.addScaled(chin.position, down, breadth);
    return frameHumanSurface(
      position,
      y,
      AutoMovieEngineVector3.normalize(squareHumanFrameVector(heading, y)),
    );
  };
}

/*
 * Where a palm braces on its own thigh, on the posture so far: the thigh
 * link's front face half the body's hand length above the knee (a `segment`
 * target, the link running from the hip to the knee), +Y the skin's outward
 * normal and +Z the thigh's direction toward the knee made square to it; with
 * `up`, +Y turned to world up at the same origin and +Z made square to that.
 */
function prepareAboveKnee(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  normal: "surface" | "up",
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
  const m: IAutoMovieBodyMeasure = context.body.measure;
  const thigh: AutoMovieHumanoidBone =
    side === "left" ? "leftUpperLeg" : "rightUpperLeg";
  const link: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieRigidTransform = humanFrameScope.prepareLink(
    context.body,
    thigh,
  );
  const point: IAutoMovieRigidTransform = preparePointHumanLink(
    context.body,
    thigh,
  )(1 - m.hand / (2 * m.thigh), "front");
  function skin(
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieRigidTransform {
    return AutoMovieEngineRigidTransform.prepareCompose(link(posture))(point);
  }
  if (normal === "surface") return skin;
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform => {
    const surface: IAutoMovieRigidTransform = skin(posture);
    const along: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      surface.rotation,
      { x: 0, y: 0, z: 1 },
    );
    return frameHumanSurface(
      surface.position,
      up,
      AutoMovieEngineVector3.normalize(squareHumanFrameVector(along, up)),
    );
  };
}
