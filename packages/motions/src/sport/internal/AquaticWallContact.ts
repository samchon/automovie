import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanSupportStepPlants } from "../../carrier/internal/HumanSupportStepPlants";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_FOOT_BEARING } from "../../internal/foot-support/HUMAN_FOOT_BEARING";
import { HumanHand } from "../../posture/internal/HumanHand";
import { HumanHandShape } from "../../internal/hand-kinematics/presets/HumanHandShape";
import {
  prepareAlignHumanHandSurface,
} from "../../internal/hand-kinematics/prepareAlignHumanHandSurface";
import { prepareHumanFootOffset } from "../../internal/jump/prepareHumanFootOffset";
import { prepareHumanFootSole } from "../../internal/foot-support/prepareHumanFootSole";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import { AquaticPosture } from "./AquaticPosture";

/*
 * The two contacts are fitted and checked independently in the wall frame.
 */
export namespace AquaticWallContact {
  /*
   * Bind each of the two wall effector anchors and its actual posed footprint.
   */
  export function prepare(
    context: AquaticPosture.Context,
    kind: "Hand" | "Foot",
    posture: IAutoMovieMotionHumanPosture,
    face: HumanSupportStepPlants.ISurface,
    centre: IAutoMovieVector3,
  ): IContactPair {
    const { body, params }: AquaticPosture.Context = context;
    const arm: boolean = kind === "Hand";
    const read: ReturnType<typeof AquaticPosture.markers> =
      AquaticPosture.markers(body, [
        `left${kind}`,
        `right${kind}`,
        arm ? "leftLowerArm" : "leftLowerLeg",
        arm ? "rightLowerArm" : "rightLowerLeg",
      ]);
    const posed: ReturnType<typeof read> = read(posture);
    const basis: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      face.rotation,
    );
    const pairs: IEffector[] = HumanHand.SIDES.map(
      (side: AutoMovieHumanSide): IEffector => {
        const bone: AutoMovieHumanoidBone = `${side}${kind}`;
        const before: IAutoMovieResolvedBone =
          posed[AutoMovieEngineBoneIndex[bone]]!;
        const local = arm
          ? HumanHand.prepareOffset(body, side, "palm", "flat")()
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
                  HumanHand.prepareOffset(body, side, site, "flat")().point,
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
      const fitted: IAutoMovieVector3 | null = HumanSupportStepPlants.fit(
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
      wall: HumanSupportStepPlants.ISurface,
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
      wall: HumanSupportStepPlants.ISurface,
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
      wall: HumanSupportStepPlants.ISurface,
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
      return AquaticPosture.translate(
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

  /*
   * Use the displayed joints at an outgoing wall boundary to start the blend.
   */
  export function prepareKey(
    context: AquaticPosture.Context,
  ): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture {
    const { body } = context;
    const resolve = prepareResolveHumanPosture(body);
    return (
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanPosture => {
      const shown: IAutoMoviePose = resolve(posture).pose;
      const joints: IAutoMovieMotionHumanPosture["joints"] = {};
      for (const joint of shown.joints)
        joints[joint.bone] = [
          joint.flexion ?? 0,
          joint.abduction ?? 0,
          joint.twist ?? 0,
        ];
      return { ...posture, joints, limbs: {} };
    };
  }

  /*
   * Prepared anchors and exact posing from the current material frame.
   */
  export interface IContactPair {
    /*
     * Initial keyed body positioned around the pair's midpoint.
     */
    start: IAutoMovieMotionHumanPosture;
    /*
     * Put another phase key at the same authored wall depth before planting.
     */
    center(
      posture: IAutoMovieMotionHumanPosture,
      wall: HumanSupportStepPlants.ISurface,
    ): IAutoMovieMotionHumanPosture;
    /*
     * Hand or foot material anchors, left then right.
     */
    anchor: readonly IAutoMovieVector3[];
    /*
     * Both effectors on the wall at the current phase pose.
     */
    make(
      posture: IAutoMovieMotionHumanPosture,
      wall: HumanSupportStepPlants.ISurface,
    ): IAutoMovieMotionHumanPosture;
    /*
     * Check each displayed socket and the extent of its footprint.
     */
    verify(
      posture: IAutoMovieMotionHumanPosture,
      wall: HumanSupportStepPlants.ISurface,
    ): number[];
  }
}

/*
 * One displayed effect's fixed wall orientation and actual local footprint.
 */
interface IEffector {
  side: AutoMovieHumanSide;
  bone: AutoMovieHumanoidBone;
  offset: IAutoMovieVector3;
  point: IAutoMovieVector3;
  outline: readonly IAutoMovieVector3[];
  rotation: IAutoMovieQuaternion;
  bend: IAutoMovieVector3;
}

/*
 * One effector planted on the wall: its anchor, and where its wrist and elbow
 * bend lie on the wall at a displayed face.
 */
interface IPlanted {
  bone: AutoMovieHumanoidBone;
  index: number;
  offset: IAutoMovieVector3;
  outline: readonly IAutoMovieVector3[];
  rotation: IAutoMovieQuaternion;
  /*
   * The flat hand's finger joints; none for a foot.
   */
  shape:
    | Partial<Record<AutoMovieHumanoidBone, readonly [number, number, number]>>
    | undefined;
  /*
   * Write the effector's goal on its limb.
   */
  write: (
    limbs: IAutoMovieMotionHumanPosture["limbs"],
    goal: IAutoMovieHumanLimbGoal,
  ) => void;
  anchor: IAutoMovieVector3;
  wrist: (wall: HumanSupportStepPlants.ISurface) => IAutoMovieVector3;
  bend: (wall: HumanSupportStepPlants.ISurface) => IAutoMovieVector3;
}

/*
 * A point of the wall's frame, in the world at a displayed face.
 */
function preparePlace(
  point: IAutoMovieVector3,
): (wall: HumanSupportStepPlants.ISurface) => IAutoMovieVector3 {
  return (wall: HumanSupportStepPlants.ISurface): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      wall.origin,
      AutoMovieEngineQuaternion.rotateVector(wall.rotation, point),
    );
}

/*
 * Identify the specific body part that cannot make its declared contact.
 */
function refusal(
  support: string | undefined,
  part: AutoMovieHumanoidBone,
  miss?: number,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "support",
    value: support,
    reason: `the displayed ${part} cannot hold its full contact on the pool wall${miss === undefined ? "" : ` (socket error ${(1000 * miss).toFixed(1)} mm)`}`,
    fix: "use a deeper or wider wall or adjust the swimmer's lane",
  });
}
