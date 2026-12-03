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
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { StrikingBody } from "./StrikingBody";
import { StrikingQuality } from "./StrikingQuality";
import { StrikingStance } from "./StrikingStance";

/*
 * Where a defence brings its arms and its checking leg: goals on the defender's
 * own body, read from the posture the body holds at that instant and from the
 * line the defender saw the weapon come in on.
 *
 * - `cover`: the glove on the incoming line just in front of the region, where
 *   the weapon will pass, not merely on the region's own normal, the elbow
 *   low.
 * - `parry`: the glove opposite the weapon's side on the line 0.6 forearm lengths
 *   ahead of the region, half a fist across it.
 * - `elbowBlock`: the glove two forearm radii off the jaw on the attacked side,
 *   the elbow over the struck region.
 * - `highBlock`: the glove two forearm radii off the temple and 0.3 forearm
 *   lengths above it, the elbow out along the temple's normal.
 * - `check`: the knee up, back toward the kick and out, the shin hanging under
 *   it, the foot dorsiflexed.
 * - `slip`, `roll`, `sway`: no limb goal, the gloves keep their guard.
 *
 * The shares of segment lengths are provisional readings of the coaching
 * descriptions the defence law cites.
 */
export namespace defendGoals {
  /*
   * A checking leg: the knee a thigh from the hip up, back toward the incoming
   * strike and across away from its side; the ankle a shank below and a little
   * behind; the foot's toes raised along the shin, its instep facing the
   * strike.
   * Parameter incoming: The strike's incoming direction.
   * Parameter sideways: The struck side, outward.
   * Parameter thigh: The thigh, metres.
   * Parameter shank: The shank, metres.
   * Returns: For the checking hip, world metres, the leg's goal.
   */
  export function prepareCheck(
    incoming: IAutoMovieVector3,
    sideways: IAutoMovieVector3,
    thigh: number,
    shank: number,
  ): (hip: IAutoMovieVector3) => IAutoMovieHumanLimbGoal {
    const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const forward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
      x: -incoming.x,
      y: 0,
      z: -incoming.z,
    });
    // The thigh and shank's steps from the hip and from the knee, and the
    // elbow hint's, which the hip does not change.
    const lift: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.scale(forward, -0.55),
            AutoMovieEngineVector3.scale(up, 0.7),
          ),
          AutoMovieEngineVector3.scale(sideways, -0.35),
        ),
      ),
      thigh,
    );
    const hang: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(up, -0.9),
          AutoMovieEngineVector3.scale(forward, -0.2),
        ),
      ),
      shank,
    );
    const behind: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      forward,
      -0.2,
    );
    const rotation: IAutoMovieQuaternion = StrikingBody.prepareFoot()(
      AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(forward, -0.6),
          AutoMovieEngineVector3.scale(up, 0.8),
        ),
      ),
      forward,
    );
    return (hip: IAutoMovieVector3): IAutoMovieHumanLimbGoal => {
      const knee: IAutoMovieVector3 = AutoMovieEngineVector3.add(hip, lift);
      return {
        point: AutoMovieEngineVector3.add(knee, hang),
        bend: AutoMovieEngineVector3.add(knee, behind),
        rotation: { ...rotation },
      };
    };
  }

  /*
   * What the defender saw of the strike at its read second.
   */
  export interface ISight {
    /*
     * The unit world direction from the weapon to the struck region.
     */
    incoming: IAutoMovieVector3;

    /*
     * The unit horizontal world direction across the incoming line.
     */
    across: IAutoMovieVector3;

    /*
     * The sign along `across` that leads outside the weapon: +1 or -1.
     */
    outside: number;
  }

  /*
   * What a defence's goals are read from, fixed over its instants.
   */
  export interface IProps {
    /*
     * The defender's body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The defence.
     */
    kind: IAutoMovieMotionHumanDefend.IParams["kind"];

    /*
     * The struck region.
     */
    region: AutoMovieHumanoidRegion;

    /*
     * The strike's own point within the region, when it declares one.
     */
    aimed: IAutoMovieHumanoidSurfaces.ITangent | undefined;

    /*
     * This exact body's fixed region/tangent frame, when already prepared by
     * the defence's geometry.
     */
    frame?: IAutoMovieHumanoidSurfaces.IFrame;
  }

  /*
   * The limb goals of a defence at full movement.
   * Parameter props: What the defence's goals are read from.
   * Returns: For the defender's posture at the instant, before its limb goals,
   * and this exact body's posture's trunk bones, borrowed within the current
   * synchronous evaluation when already resolved, the goals of the limbs the
   * defence moves; the others keep theirs.
   */
  export function prepareAt(
    props: IProps,
    attackedSide: AutoMovieHumanSide,
  ): (
    sight: ISight,
  ) => (
    posture: IAutoMovieMotionHumanPosture,
    placed?: IAutoMovieResolvedBones,
  ) => Partial<IAutoMovieMotionHumanPosture["limbs"]> {
    if (props.kind === "slip" || props.kind === "roll" || props.kind === "sway")
      return () => (): Partial<IAutoMovieMotionHumanPosture["limbs"]> => ({});
    const { body } = props;
    const m = body.measure;
    const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const fist: number = StrikingQuality.fist(m.hand);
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
    const trunk: ReturnType<typeof StrikingBody.prepareTrunk> =
      StrikingBody.prepareTrunk(body);
    const framed: IAutoMovieHumanoidSurfaces.IFrame | undefined =
      props.frame ??
      (props.kind === "cover" ||
      props.kind === "parry" ||
      props.kind === "elbowBlock"
        ? StrikingBody.frame(body, props.region, props.aimed)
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
      ReturnType<typeof StrikingStance.prepareGlove>
    > = {
      left: StrikingStance.prepareGlove(body, "left"),
      right: StrikingStance.prepareGlove(body, "right"),
    };
    const jawAt: ReturnType<typeof StrikingBody.prepareRegion> | undefined =
      props.kind === "elbowBlock"
        ? StrikingBody.prepareRegion(
            body,
            attackedSide === "left" ? "jawLeft" : "jawRight",
          )
        : undefined;
    const templeAt: ReturnType<typeof StrikingBody.prepareRegion> | undefined =
      props.kind === "highBlock"
        ? StrikingBody.prepareRegion(
            body,
            attackedSide === "left" ? "templeLeft" : "templeRight",
          )
        : undefined;
    const singleCover: boolean = /Left$|Right$/.test(props.region);
    return ({ incoming, across, outside }: ISight) => {
      const toward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
        x: -incoming.x,
        y: 0,
        z: -incoming.z,
      });
      const lowOffset: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(up, -0.8 * m.upperArm),
        AutoMovieEngineVector3.scale(toward, 0.5 * m.upperArm),
      );
      const checkGoal: ReturnType<typeof prepareCheck> | undefined =
        hipAt === undefined
          ? undefined
          : prepareCheck(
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
}

/*
 * The alternatives of `AtArmResult`'s site.
 */
type AtArmResult = "leftArm" | "rightArm";
