import { AutoMovieEngineQuaternion, AutoMovieEngineBoneIndex, AutoMovieEngineVector3, AutoMovieEngineRigidTransform } from "@automovie/engine";
import type { IAutoMovieMotionHumanPosture, IAutoMovieVector3, IAutoMovieQuaternion, AutoMovieHumanSide, AutoMovieHumanoidBone, IAutoMovieResolvedBone, IAutoMovieHumanLimbGoal } from "@automovie/interface";
import { HUMAN_FOOT_BEARING } from "../../foot-support/HUMAN_FOOT_BEARING";
import { HumanHandShape } from "../../hand-kinematics/presets/HumanHandShape";
import { prepareAlignHumanHandSurface } from "../../hand-kinematics/prepareAlignHumanHandSurface";
import { prepareHumanFootOffset } from "../../jump/prepareHumanFootOffset";
import { prepareHumanFootSole } from "../../foot-support/prepareHumanFootSole";

import type { Context as AquaticPostureContext } from "../../aquatic-support/aquatic-posture/Context";
import type { ISurface as IHumanSupportStepPlantsSurface } from "../../carrier-support/human-support-step-plants/ISurface";
import type { IContactPair as IAquaticWallContactContactPair } from "./IContactPair";
import { markers as aquaticPostureMarkers } from "../../aquatic-support/aquatic-posture/markers";
import type { IEffector } from "./IEffector";
import { SIDES as HUMAN_HAND_SIDES } from "../../hand-placement/human-hand/SIDES";
import { prepareOffset as humanHandPrepareOffset } from "../../hand-placement/human-hand/prepareOffset";
import type { IPlanted } from "./IPlanted";
import { fit as humanSupportStepPlantsFit } from "../../carrier-support/human-support-step-plants/fit";
import { refusal } from "./refusal";
import { preparePlace } from "./preparePlace";
import { translate as aquaticPostureTranslate } from "../../aquatic-support/aquatic-posture/translate";

/**
 * Bind each of the two wall effector anchors and its actual posed footprint.
 */
export function prepare(
  context: AquaticPostureContext,
  kind: "Hand" | "Foot",
  posture: IAutoMovieMotionHumanPosture,
  face: IHumanSupportStepPlantsSurface,
  centre: IAutoMovieVector3,
): IAquaticWallContactContactPair {
  const { body, params }: AquaticPostureContext = context;
  const arm: boolean = kind === "Hand";
  const read: ReturnType<typeof aquaticPostureMarkers> =
    aquaticPostureMarkers(body, [
      `left${kind}`,
      `right${kind}`,
      arm ? "leftLowerArm" : "leftLowerLeg",
      arm ? "rightLowerArm" : "rightLowerLeg",
    ]);
  const posed: ReturnType<typeof read> = read(posture);
  const basis: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    face.rotation,
  );
  const pairs: IEffector[] = HUMAN_HAND_SIDES.map(
    (side: AutoMovieHumanSide): IEffector => {
      const bone: AutoMovieHumanoidBone = `${side}${kind}`;
      const before: IAutoMovieResolvedBone =
        posed[AutoMovieEngineBoneIndex[bone]]!;
      const local = arm
        ? humanHandPrepareOffset(body, side, "palm", "flat")()
        : {
            point: prepareHumanFootOffset(body, side, "sole")(),
            normal: { x: 0, y: -1, z: 0 },
            forward: { x: 0, y: 0, z: 1 },
          };
      const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        before.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(
          before.worldRotation,
          local.point,
        ),
      );
      const relative: IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.multiply(basis, before.worldRotation);
      const forward: IAutoMovieVector3 =
        AutoMovieEngineQuaternion.rotateVector(relative, local.forward);
      const inWall: IAutoMovieQuaternion = prepareAlignHumanHandSurface(
        local,
      )({
        normal: { x: 0, y: -1, z: 0 },
        forward:
          Math.hypot(forward.x, forward.z) > 1e-6
            ? forward
            : { x: 0, y: 0, z: -1 },
      });
      const outline: readonly IAutoMovieVector3[] = arm
        ? [
            local.point,
            ...(
              ["thumbPad", "indexPad", "middlePad", "littlePad"] as const
            ).map(
              (site): IAutoMovieVector3 =>
                humanHandPrepareOffset(body, side, site, "flat")().point,
            ),
          ]
        : prepareHumanFootSole(
            body,
            side,
          )({
            ankle: AutoMovieEngineVector3.create(0, 0, 0),
            rotation: AutoMovieEngineQuaternion.identity(),
          });
      const lower: AutoMovieHumanoidBone = arm
        ? `${side}LowerArm`
        : `${side}LowerLeg`;
      const bend: IAutoMovieVector3 =
        posed[AutoMovieEngineBoneIndex[lower]]!.worldPosition;
      return {
        side,
        bone,
        offset: local.point,
        point,
        outline,
        rotation: inWall,
        bend: AutoMovieEngineQuaternion.rotateVector(
          basis,
          AutoMovieEngineVector3.subtract(bend, face.origin),
        ),
      };
    },
  );
  const middle: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    pairs[0]!.point,
    pairs[1]!.point,
  )(0.5);
  const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    centre,
    middle,
  );
  const shift: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    basis,
    delta,
  );
  const facePoint = AutoMovieEngineRigidTransform.prepareLocalPoint({
    position: face.origin,
    rotation: face.rotation,
  });
  const planted: IPlanted[] = pairs.map((effector: IEffector): IPlanted => {
    const aimed: IAutoMovieVector3 = facePoint(
      AutoMovieEngineVector3.add(effector.point, delta),
    );
    const projected: IAutoMovieVector3 = { ...aimed, y: 0 };
    const wrist: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      projected,
      AutoMovieEngineQuaternion.rotateVector(
        effector.rotation,
        effector.offset,
      ),
    );
    const footprint: IAutoMovieVector3[] = effector.outline.map(
      (point: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieEngineVector3.add(
          wrist,
          AutoMovieEngineQuaternion.rotateVector(effector.rotation, point),
        ),
    );
    const fitted: IAutoMovieVector3 | null = humanSupportStepPlantsFit(
      {
        origin: AutoMovieEngineVector3.create(0, 0, 0),
        rotation: AutoMovieEngineQuaternion.identity(),
        width: face.width,
        depth: face.depth,
      },
      footprint,
    );
    if (fitted === null) throw refusal(params.support, effector.bone);
    const anchor: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      projected,
      fitted,
    );
    const limb: keyof IAutoMovieMotionHumanPosture["limbs"] = `${effector.side}${arm ? "Arm" : "Leg"}`;
    return {
      bone: effector.bone,
      index: AutoMovieEngineBoneIndex[effector.bone],
      offset: effector.offset,
      outline: effector.outline,
      rotation: effector.rotation,
      shape: arm ? HumanHandShape(effector.side, "flat") : undefined,
      write: (
        limbs: IAutoMovieMotionHumanPosture["limbs"],
        goal: IAutoMovieHumanLimbGoal,
      ): void => {
        limbs[limb] = goal;
      },
      anchor,
      wrist: preparePlace(
        AutoMovieEngineVector3.subtract(
          anchor,
          AutoMovieEngineQuaternion.rotateVector(
            effector.rotation,
            effector.offset,
          ),
        ),
      ),
      bend: preparePlace(AutoMovieEngineVector3.add(effector.bend, shift)),
    };
  });
  const anchor: IAutoMovieVector3[] = planted.map(
    (effector: IPlanted): IAutoMovieVector3 => effector.anchor,
  );
  function make(
    at: IAutoMovieMotionHumanPosture,
    wall: IHumanSupportStepPlantsSurface,
  ): IAutoMovieMotionHumanPosture {
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...at.limbs };
    const joints: IAutoMovieMotionHumanPosture["joints"] = { ...at.joints };
    for (const effector of planted) {
      const rotation: IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.multiply(wall.rotation, effector.rotation);
      const point: IAutoMovieVector3 = effector.wrist(wall);
      const goal: IAutoMovieHumanLimbGoal = {
        point,
        rotation,
        contact: effector.offset,
        bend: effector.bend(wall),
      };
      effector.write(limbs, goal);
      if (effector.shape !== undefined) Object.assign(joints, effector.shape);
    }
    return { ...at, limbs, joints };
  }
  function verify(
    at: IAutoMovieMotionHumanPosture,
    wall: IHumanSupportStepPlantsSurface,
  ): number[] {
    const shown: ReturnType<typeof read> = read(at);
    const inWall = AutoMovieEngineRigidTransform.prepareLocalPoint({
      position: wall.origin,
      rotation: wall.rotation,
    });
    return planted.map((effector: IPlanted): number => {
      const bone: IAutoMovieResolvedBone = shown[effector.index]!;
      const world = AutoMovieEngineRigidTransform.preparePoint({
        position: bone.worldPosition,
        rotation: bone.worldRotation,
      });
      function local(point: IAutoMovieVector3): IAutoMovieVector3 {
        return inWall(world(point));
      }
      const point: IAutoMovieVector3 = local(effector.offset);
      const miss: number = AutoMovieEngineVector3.distance(
        point,
        effector.anchor,
      );
      if (
        miss > HUMAN_FOOT_BEARING ||
        effector.outline.some((point: IAutoMovieVector3): boolean => {
          const p: IAutoMovieVector3 = local(point);
          return (
            Math.abs(p.x) > wall.width / 2 + 1e-9 ||
            Math.abs(p.z) > wall.depth / 2 + 1e-9
          );
        })
      )
        throw refusal(params.support, effector.bone, miss);
      return point.y;
    });
  }
  function center(
    at: IAutoMovieMotionHumanPosture,
    wall: IHumanSupportStepPlantsSurface,
    posed: ReturnType<typeof read> = read(at),
  ): IAutoMovieMotionHumanPosture {
    // A new sole or palm rotation changes its lever from the joint to
    // the wall. Centre the body between the newly fitted joints, while
    // the two limbs independently take the difference to their anchors.
    const shifts: IAutoMovieVector3[] = planted.map(
      (effector: IPlanted): IAutoMovieVector3 => {
        const bone: IAutoMovieResolvedBone = posed[effector.index]!;
        return AutoMovieEngineVector3.subtract(
          effector.wrist(wall),
          bone.worldPosition,
        );
      },
    );
    return aquaticPostureTranslate(
      at,
      AutoMovieEngineVector3.add(
        at.root,
        AutoMovieEngineVector3.prepareLerp(shifts[0]!, shifts[1]!)(0.5),
      ),
    );
  }
  return {
    start: center(posture, face, posed),
    center,
    make,
    verify,
    anchor,
  };
}
