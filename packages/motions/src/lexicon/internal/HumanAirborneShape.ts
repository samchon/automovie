import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanAirborneShape,
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareAssembleHumanPosture,
} from "../../posture/internal/prepareAssembleHumanPosture";
import { prepareOmitHumanLimbs } from "../../posture/internal/prepareOmitHumanLimbs";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";

/*
 * The body shapes held in flight: tuck, pike, layout, straddle and the twisting
 * arm sets, each a layer laid over a jump's flight window, so the flight pass
 * (`HumanPerformanceFlight`) reads the composed shape and turns the body by it:
 * a tuck turns faster than a layout by the ratio of their moments about the
 * somersault axis.
 *
 * Each shape holds clinical joint angles for the channels it claims, set over
 * what the flight holds there; a goal the flight holds on a limb the shape
 * claims is moved to where the shape's joints put that limb's end joint, since
 * a held tuck is a joint shape and not a foot placed somewhere, and a layer's
 * weight moves a goal both postures hold but keeps one only the base holds
 * until the full weight drops it at once, which would snap the limb mid-air.
 * The positions are the gymnastic and diving position names (tuck: hips and
 * knees bent; pike: hips bent, knees straight; layout: straight; straddle: legs
 * apart), with angles that are provisional: no rulebook or kinematic study was
 * read for them.
 *
 * Schedule a shape over the flight as a windowed layer, from the jump's
 * `takeoff` to its `touchdown`.
 */
export namespace HumanAirborneShape {
  /*
   * The shape names, as data.
   */
  export const SHAPES = [
    "tuck",
    "pike",
    "layout",
    "straddle",
    "armsIn",
    "armsUp",
  ] as const satisfies readonly NonNullable<IAutoMovieMotionHumanAirborneShape.Shape>[];

  /*
   * Each shape's clinical joint angles, degrees `[flexion, abduction, twist]`
   * (provisional).
   */
  export const ANGLES: Readonly<
    Record<
      IAutoMovieMotionHumanAirborneShape.Shape,
      Partial<Record<AutoMovieHumanoidBone, readonly [number, number, number]>>
    >
  > = {
    tuck: {
      leftUpperLeg: [120, 0, 0],
      rightUpperLeg: [120, 0, 0],
      leftLowerLeg: [130, 0, 0],
      rightLowerLeg: [130, 0, 0],
    },
    pike: {
      leftUpperLeg: [110, 0, 0],
      rightUpperLeg: [110, 0, 0],
      leftLowerLeg: [0, 0, 0],
      rightLowerLeg: [0, 0, 0],
    },
    layout: {
      leftUpperLeg: [0, 0, 0],
      rightUpperLeg: [0, 0, 0],
      leftLowerLeg: [0, 0, 0],
      rightLowerLeg: [0, 0, 0],
    },
    straddle: {
      leftUpperLeg: [90, 40, 0],
      rightUpperLeg: [90, 40, 0],
      leftLowerLeg: [0, 0, 0],
      rightLowerLeg: [0, 0, 0],
    },
    armsIn: {
      leftUpperArm: [30, -10, 0],
      rightUpperArm: [30, -10, 0],
      leftLowerArm: [120, 0, 0],
      rightLowerArm: [120, 0, 0],
    },
    armsUp: {
      leftUpperArm: [170, 0, 0],
      rightUpperArm: [170, 0, 0],
      leftLowerArm: [0, 0, 0],
      rightLowerArm: [0, 0, 0],
    },
  };

  /*
   * A shape as a layer.
   * Parameter shape: The shape.
   * Returns: The layer, named after the shape; it claims the legs or the arms
   * it shapes and reads the person's body from its context.
   */
  export function prepareLayer(
    shape: IAutoMovieMotionHumanAirborneShape.Shape,
  ): IShapeLayer {
    const definition: IDefinition = prepareShape(shape);
    return {
      name: shape,
      channels: definition.channels,
      blend: definition.blend,
      lend: definition.blend,
      apply: (
        posture: IAutoMovieMotionHumanPosture,
        t: number,
        context: IAutoMovieMotionHumanLayer.IContext,
      ): IAutoMovieMotionHumanPosture =>
        definition.blend(posture, t, context, 1),
    };
  }

  /*
   * Apply a native shape at layer-local seconds and optionally lend the
   * assembly used to place its held goals. The context supplies the performing
   * body and the weight is the layer's blend fraction. The returned posture
   * uses the input posture's frame.
   */
  export type ShapeBlend = (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
    context: IAutoMovieMotionHumanLayer.IContext,
    weight: number,
    assembly?: IAutoMovieMotionHumanPosture.ReceiveAssembly,
  ) => IAutoMovieMotionHumanPosture;

  /*
   * A shape needs the underlying posture and fade weight at the same second
   * to move held goals along the joint arc.
   */
  interface IShapeLayer {
    name: IAutoMovieMotionHumanAirborneShape.Shape;
    channels: readonly AutoMovieHumanLimb[];
    blend: ShapeBlend;
    lend: ShapeBlend;
    apply(
      posture: IAutoMovieMotionHumanPosture,
      t: number,
      context: IAutoMovieMotionHumanLayer.IContext,
    ): IAutoMovieMotionHumanPosture;
  }

  /*
   * The limb channels and posture blend for one airborne shape.
   */
  interface IDefinition {
    channels: AutoMovieHumanLimb[];
    blend: ShapeBlend;
  }

  /*
   * Construct the clinical keys, demanded limb chains and their native blend.
   */
  function prepareShape(
    shape: IAutoMovieMotionHumanAirborneShape.Shape,
  ): IDefinition {
    const joints: Partial<
      Record<AutoMovieHumanoidBone, readonly [number, number, number]>
    > = ANGLES[shape];
    const legs: boolean =
      joints.leftUpperLeg !== undefined ||
      joints.rightUpperLeg !== undefined ||
      joints.leftLowerLeg !== undefined ||
      joints.rightLowerLeg !== undefined;
    const claimed: readonly AutoMovieHumanLimb[] = legs
      ? ["leftLeg", "rightLeg"]
      : ["leftArm", "rightArm"];
    const requested: AutoMovieHumanoidBone[] = [];
    const demands: Partial<
      Record<AutoMovieHumanLimb, readonly AutoMovieHumanoidBone[]>
    > = {};
    // A limb's chain holds three distinct bones, and the two claimed limbs
    // share none.
    for (const limb of claimed) {
      const chain: AutoMovieHumanoidBone[] = [...CHAIN[limb]];
      demands[limb] = chain;
      requested.push(...chain);
    }
    const omit: ReturnType<typeof prepareOmitHumanLimbs> =
      prepareOmitHumanLimbs(claimed);
    const blend: ShapeBlend = (
      posture: IAutoMovieMotionHumanPosture,
      _t: number,
      context: IAutoMovieMotionHumanLayer.IContext,
      weight: number,
      assembly?: IAutoMovieMotionHumanPosture.ReceiveAssembly,
    ): IAutoMovieMotionHumanPosture => {
      if (weight <= 0) return posture;
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = omit(posture.limbs);
      const held: AutoMovieHumanLimb[] = [];
      for (const limb of claimed)
        if (posture.limbs[limb] !== undefined) held.push(limb);
      const local: IAutoMovieMotionHumanPosture["joints"] = {
        ...posture.joints,
        ...joints,
      };
      // Fade in the body's clinical joint coordinates. A held endpoint follows
      // the joint arc below, including when the original foot came from IK.
      if (weight < 1) {
        const base: IAutoMoviePose | undefined =
          held.length === 0
            ? undefined
            : prepareResolveHumanPosture(context.body, requested)(posture)
                .pose;
        for (const limb of claimed) {
          for (const bone of CHAIN[limb]) {
            const to: readonly [number, number, number] | undefined =
              joints[bone];
            if (to === undefined) continue;
            const actual: IAutoMovieJointPose | undefined = base?.joints.find(
              (joint: IAutoMovieJointPose): boolean => joint.bone === bone,
            );
            const authored: readonly [number, number, number] | undefined =
              posture.joints[bone];
            const x: number = actual?.flexion ?? authored?.[0] ?? 0;
            const y: number = actual?.abduction ?? authored?.[1] ?? 0;
            const z: number = actual?.twist ?? authored?.[2] ?? 0;
            local[bone] = [
              x + weight * (to[0] - x),
              y + weight * (to[1] - y),
              z + weight * (to[2] - z),
            ];
          }
        }
      }
      const shaped: IAutoMovieMotionHumanPosture = {
        ...posture,
        joints: local,
        limbs,
      };
      if (held.length === 0) return shaped;
      const observed: readonly AutoMovieHumanoidBone[] =
        held.length === claimed.length ? requested : demands[held[0]!]!;

      // A held goal goes where the shape's joints put the end joint, posed
      // before the whole-body turn the goals are stated under, so a
      // fading layer moves the goal there and never drops it mid-air.
      const { rotation: turned, ...unturned } = shaped;
      const still: IAutoMovieMotionHumanPosture =
        turned === undefined ? shaped : unturned;
      // No limb or digit changes the direct pose here. Its root and joints
      // are also those of the final authored goals added to limbs below.
      const direct: IAutoMovieMotionHumanPosture.IAssembled | undefined =
        assembly !== undefined &&
        still === shaped &&
        still.digits === undefined &&
        limbs.leftArm === undefined &&
        limbs.rightArm === undefined &&
        limbs.leftLeg === undefined &&
        limbs.rightLeg === undefined
          ? prepareAssembleHumanPosture(context.body)(still)
          : undefined;
      const pose: IAutoMoviePose =
        direct?.pose ??
        prepareResolveHumanPosture(context.body, observed)(still).pose;
      const bones: IAutoMovieResolvedBones = preparePoseBones(
        context.body,
        observed,
      )(pose);
      function at(bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
        return bones[AutoMovieEngineBoneIndex[bone]]!.worldPosition;
      }
      for (const limb of held) {
        const [upper, middle, end]: readonly [
          AutoMovieHumanoidBone,
          AutoMovieHumanoidBone,
          AutoMovieHumanoidBone,
        ] = CHAIN[limb];
        const top: IAutoMovieVector3 = at(upper);
        const joint: IAutoMovieVector3 = at(middle);
        const point: IAutoMovieVector3 = at(end);
        const axis: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          point,
          top,
        );
        const along: number =
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(joint, top),
            axis,
          ) / AutoMovieEngineVector3.dot(axis, axis);
        const out: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          joint,
          AutoMovieEngineVector3.add(
            top,
            AutoMovieEngineVector3.scale(axis, along),
          ),
        );
        const goal: IAutoMovieHumanLimbGoal = posture.limbs[limb]!;
        limbs[limb] = {
          ...goal,
          point,
          bend:
            AutoMovieEngineVector3.length(out) >
            Math.sqrt(Number.EPSILON) * AutoMovieEngineVector3.length(axis)
              ? AutoMovieEngineVector3.add(joint, out)
              : goal.bend,
        };
      }
      if (direct !== undefined) assembly!(direct);
      return shaped;
    };
    return { channels: [...claimed], blend };
  }

  /*
   * Each limb's upper, middle and end joints' bones.
   */
  const CHAIN: Readonly<
    Record<
      AutoMovieHumanLimb,
      readonly [
        AutoMovieHumanoidBone,
        AutoMovieHumanoidBone,
        AutoMovieHumanoidBone,
      ]
    >
  > = {
    leftArm: ["leftUpperArm", "leftLowerArm", "leftHand"],
    rightArm: ["rightUpperArm", "rightLowerArm", "rightHand"],
    leftLeg: ["leftUpperLeg", "leftLowerLeg", "leftFoot"],
    rightLeg: ["rightUpperLeg", "rightLowerLeg", "rightFoot"],
  };
}
