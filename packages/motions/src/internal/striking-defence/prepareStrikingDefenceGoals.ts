import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDefend,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareStrikingRegion } from "../striking-body/prepareStrikingRegion";
import { prepareStrikingTrunkBones } from "../striking-body/prepareStrikingTrunkBones";
import { readStrikingRegionFrame } from "../striking-body/readStrikingRegionFrame";
import { measureStrikingFistRadius } from "../striking-contact/measureStrikingFistRadius";
import { prepareStrikingGloveGoal } from "../striking-guard/prepareStrikingGloveGoal";
import type { IStrikingDefenceSight } from "./IStrikingDefenceSight";
import { prepareStrikingDefenceCheck } from "./prepareStrikingDefenceCheck";

/** Prepare the limb goals the staged response reads from the incoming line. */
export function prepareStrikingDefenceGoals(
  props: IStrikingDefenceGoalsInput,
  attackedSide: AutoMovieHumanSide,
): (
  sight: IStrikingDefenceSight,
) => (
  posture: IAutoMovieMotionHumanPosture,
  placed?: IAutoMovieResolvedBones,
) => Partial<IAutoMovieMotionHumanPosture["limbs"]> {
  if (props.kind === "slip" || props.kind === "roll" || props.kind === "sway")
    return () => (): Partial<IAutoMovieMotionHumanPosture["limbs"]> => ({});
  const { body } = props;
  const m = body.measure;
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const fist: number = measureStrikingFistRadius(m.hand);
  const shoulderAt: Record<AutoMovieHumanSide, number> = {
    left: AutoMovieEngineBoneIndex.leftUpperArm,
    right: AutoMovieEngineBoneIndex.rightUpperArm,
  };
  const hipAt: number | undefined =
    props.kind === "check"
      ? attackedSide === "left"
        ? AutoMovieEngineBoneIndex.leftUpperLeg
        : AutoMovieEngineBoneIndex.rightUpperLeg
      : undefined;
  // The trunk read when the caller gives no posed bones, the attacked
  // region's centre and placed frame, each a closed form of the posed bones
  // read where a goal needs it, and the gloves' goals, prepared once with the
  // body and the region the defence meets.
  const trunk: ReturnType<typeof prepareStrikingTrunkBones> =
    prepareStrikingTrunkBones(body);
  const framed: IAutoMovieHumanoidSurfaces.IFrame | undefined =
    props.frame ??
    (props.kind === "cover" ||
    props.kind === "parry" ||
    props.kind === "elbowBlock"
      ? readStrikingRegionFrame(body, props.region, props.aimed)
      : undefined);
  const pointAt:
    | ReturnType<
        typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint
      >
    | undefined =
    framed === undefined
      ? undefined
      : AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
          framed,
        );
  const placeAt:
    | ReturnType<
        typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
      >
    | undefined =
    framed === undefined
      ? undefined
      : AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
          framed,
        );
  const gloves: Record<
    AutoMovieHumanSide,
    ReturnType<typeof prepareStrikingGloveGoal>
  > = {
    left: prepareStrikingGloveGoal(body, "left"),
    right: prepareStrikingGloveGoal(body, "right"),
  };
  const jawAt: ReturnType<typeof prepareStrikingRegion> | undefined =
    props.kind === "elbowBlock"
      ? prepareStrikingRegion(
          body,
          attackedSide === "left" ? "jawLeft" : "jawRight",
        )
      : undefined;
  const templeAt: ReturnType<typeof prepareStrikingRegion> | undefined =
    props.kind === "highBlock"
      ? prepareStrikingRegion(
          body,
          attackedSide === "left" ? "templeLeft" : "templeRight",
        )
      : undefined;
  const singleCover: boolean = /Left$|Right$/.test(props.region);
  return ({ incoming, across, outside }: IStrikingDefenceSight) => {
    const toward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
      x: -incoming.x,
      y: 0,
      z: -incoming.z,
    });
    const lowOffset: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(up, -0.8 * m.upperArm),
      AutoMovieEngineVector3.scale(toward, 0.5 * m.upperArm),
    );
    const checkGoal: ReturnType<typeof prepareStrikingDefenceCheck> | undefined =
      hipAt === undefined
        ? undefined
        : prepareStrikingDefenceCheck(
            incoming,
            AutoMovieEngineVector3.scale(across, outside),
            m.thigh,
            m.shank,
          );
    return (
      posture: IAutoMovieMotionHumanPosture,
      placed?: IAutoMovieResolvedBones,
    ): Partial<IAutoMovieMotionHumanPosture["limbs"]> => {
      const bones: IAutoMovieResolvedBones = placed ?? trunk(posture);
      function regionPoint(): IAutoMovieVector3 {
        return pointAt!(bones[AutoMovieEngineBoneIndex[framed!.bone]]!);
      }
      function region(): IAutoMovieHumanoidSurfaces.IPlaceResult {
        return placeAt!(bones[AutoMovieEngineBoneIndex[framed!.bone]]!);
      }
      function glove(
        side: AutoMovieHumanSide,
        at: IAutoMovieVector3,
        elbow: IAutoMovieVector3,
      ): IAutoMovieHumanLimbGoal {
        return gloves[side](at, elbow);
      }
      function shoulder(side: AutoMovieHumanSide): IAutoMovieVector3 {
        return bones[shoulderAt[side]]!.worldPosition;
      }
      function low(side: AutoMovieHumanSide): IAutoMovieVector3 {
        return AutoMovieEngineVector3.add(shoulder(side), lowOffset);
      }
      const out: Partial<IAutoMovieMotionHumanPosture["limbs"]> = {};
      function arm(side: AutoMovieHumanSide): AtArmResult {
        return side === "left" ? "leftArm" : "rightArm";
      }
      function cover(side: AutoMovieHumanSide, at: IAutoMovieVector3): void {
        // The glove on the incoming line just in front of the region, where
        // the weapon will pass, not merely on the region's own normal.
        out[arm(side)] = glove(side, at, low(side));
      }
      switch (props.kind) {
        case "cover": {
          const at: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
            regionPoint(),
            AutoMovieEngineVector3.scale(
              incoming,
              m.forearmRadius + 2 * fist,
            ),
          );
          if (singleCover) cover(attackedSide, at);
          else {
            cover("left", at);
            cover("right", at);
          }
          break;
        }
        case "parry": {
          const side: AutoMovieHumanSide = outside > 0 ? "left" : "right";
          const meet: IAutoMovieVector3 = AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.subtract(
              regionPoint(),
              AutoMovieEngineVector3.scale(incoming, 0.6 * m.forearm),
            ),
            AutoMovieEngineVector3.scale(across, -outside * 0.5 * fist),
          );
          out[arm(side)] = glove(side, meet, low(side));
          break;
        }
        case "elbowBlock": {
          const jaw = jawAt!(bones);
          const at: IAutoMovieVector3 = AutoMovieEngineVector3.add(
            jaw.point,
            AutoMovieEngineVector3.scale(jaw.normal, 2 * m.forearmRadius),
          );
          const placedRegion: IAutoMovieHumanoidSurfaces.IPlaceResult =
            region();
          out[arm(attackedSide)] = glove(
            attackedSide,
            at,
            AutoMovieEngineVector3.add(
              placedRegion.point,
              AutoMovieEngineVector3.scale(
                placedRegion.normal,
                0.5 * m.upperArm,
              ),
            ),
          );
          break;
        }
        case "highBlock": {
          const temple = templeAt!(bones);
          const at: IAutoMovieVector3 = AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.add(
              temple.point,
              AutoMovieEngineVector3.scale(
                temple.normal,
                2 * m.forearmRadius,
              ),
            ),
            AutoMovieEngineVector3.scale(up, 0.3 * m.forearm),
          );
          const elbow: IAutoMovieVector3 = AutoMovieEngineVector3.add(
            shoulder(attackedSide),
            AutoMovieEngineVector3.add(
              AutoMovieEngineVector3.scale(temple.normal, m.upperArm),
              AutoMovieEngineVector3.scale(
                AutoMovieEngineVector3.scale(incoming, -1),
                0.3 * m.upperArm,
              ),
            ),
          );
          out[arm(attackedSide)] = glove(attackedSide, at, elbow);
          break;
        }
        case "check": {
          const hip: IAutoMovieVector3 = bones[hipAt!]!.worldPosition;
          out[attackedSide === "left" ? "leftLeg" : "rightLeg"] =
            checkGoal!(hip);
          break;
        }
        case "slip":
        case "roll":
        case "sway":
          break;
      }
      return out;
    };
  };
}

interface IStrikingDefenceGoalsInput {
  /**
   * The defender's body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The defence.
   */
  kind: IAutoMovieMotionHumanDefend.IParams["kind"];

  /**
   * The struck region.
   */
  region: AutoMovieHumanoidRegion;

  /**
   * The strike's own point within the region, when it declares one.
   */
  aimed: IAutoMovieHumanoidSurfaces.ITangent | undefined;

  /**
   * This exact body's fixed region/tangent frame, when already prepared by
   * the defence's geometry.
   */
  frame?: IAutoMovieHumanoidSurfaces.IFrame;
}

type AtArmResult = "leftArm" | "rightArm";
