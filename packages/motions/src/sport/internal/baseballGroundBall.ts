import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBaseball,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPlaced,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionManner,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanArmPlannedTogether } from "../../compose/internal/AutoMovieMotionHumanArmPlanned";
import { humanPlacedWrist } from "../../compose/internal/humanPlacedWrist";
import { prepareHumanTrunkResolve } from "../../compose/internal/prepareHumanTrunkResolve";
import { exercise } from "../../exercise/internal/exercise";
import { HUMAN_BONES_SHOULDERS } from "../../posture/internal/HUMAN_BONES_SHOULDERS";
import { AutoMovieMotionHumanBaseball } from "./AutoMovieMotionHumanBaseball";
import { humanTrunkPoseFooting } from "../../compose/internal/humanTrunkPoseFooting";
import { humanTrunkPoseSunk } from "../../compose/internal/humanTrunkPoseSunk";
import { humanTrunkPosePlanted } from "../../compose/internal/humanTrunkPosePlanted";

/*
 * A fielder's ground ball: the crouch to the ball and both hands placed, the
 * gloved left on the floor ahead of the shoulders open forward and up with the
 * fingers down, the right over it.
 *
 * Part of `baseball.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `groundBall`.
 */
export function baseballGroundBall(
  prepared: baseballGroundBall.IPrepared,
): () => IAutoMovieMotionHumanPrimitive[] {
  const {
    local,
    entry,
    arm,
    body,
    m,
    modifiers,
    context,
    crouch,
    placed,
  }: baseballGroundBall.IPrepared = prepared;
  return (): IAutoMovieMotionHumanPrimitive[] => {
    // The glove on the floor ahead of the shoulders, open forward and up with the fingers down.
    const front: IAutoMovieVector3 = local(entry, { x: 0, y: 0, z: 1 });
    const facing: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
      ...front,
      y: 1,
    });
    const fingers: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
      ...front,
      y: -1,
    });
    const ahead: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      front,
      AutoMovieMotionHumanBaseball.AHEAD * arm,
    );
    function prepareGlovePoint(
      up: number,
    ): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
      return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
        AutoMovieEngineVector3.add(
          {
            ...AutoMovieMotionHumanPlaced.shoulders(body, posture),
            y: up * arm,
          },
          ahead,
        );
    }
    function prepareGlove(
      up: number,
    ): (
      posture: IAutoMovieMotionHumanPosture,
    ) => IAutoMovieMotionHumanPlaced.IWristPlace {
      const point: ReturnType<typeof prepareGlovePoint> =
        prepareGlovePoint(up);
      return (
        posture: IAutoMovieMotionHumanPosture,
      ): IAutoMovieMotionHumanPlaced.IWristPlace => ({
        point: point(posture),
        facing,
        forward: fingers,
      });
    }
    // The glove's palm stands on its fingertips, which point 45 degrees down.
    const low: number = (Math.SQRT1_2 * m.hand) / 2 / arm;
    const glove: ReturnType<typeof prepareGlove> = prepareGlove(low);
    const raised: ReturnType<typeof prepareGlovePoint> = prepareGlovePoint(
      low + 0.2,
    );
    // The hips fall to the squat's depth. Find the trunk's remaining
    // inclination in the same planted geometry the display will use.
    const depth: number = exercise.drop(m, "parallel");
    const planted: IAutoMovieMotionHumanPosture = humanTrunkPosePlanted(
      body,
      entry,
      humanTrunkPoseFooting(body, entry),
      ["left", "right"],
    );
    const read: ReturnType<typeof prepareHumanTrunkResolve> =
      prepareHumanTrunkResolve(body, HUMAN_BONES_SHOULDERS);
    const wristFromPalm: IAutoMovieVector3 = humanPlacedWrist(body, "left", {
      point: { x: 0, y: low * arm, z: 0 },
      facing,
      forward: fingers,
    });
    function outside(pitch: number): boolean {
      const bones: ReturnType<typeof read> = read(
        humanTrunkPoseSunk(body, planted, depth * modifiers.extent, pitch, 0),
      );
      const left: IAutoMovieVector3 =
        bones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition;
      const mid: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
        left,
        bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition,
        0.5,
      );
      const wrist: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        { ...mid, y: 0 },
        AutoMovieEngineVector3.add(wristFromPalm, ahead),
      );
      const span: number =
        (AutoMovieMotionHumanBaseball.REACH * arm) ** 2 -
        (left.x - wrist.x) ** 2 -
        (left.z - wrist.z) ** 2;
      return span < 0 || left.y - wrist.y > Math.sqrt(span);
    }
    // Bound a pitch bracket by the contact skin over the upper body's
    // measured reach from the hips, and keep the reachable bracket end.
    const tolerance: number =
      (180 * AutoMovieEngineFilmTolerance.SELF) /
      (Math.PI * (m.shoulderHeight - m.hipHeight));
    const inclination: number = !outside(0)
      ? 0
      : outside(AutoMovieMotionHumanBaseball.INCLINED)
        ? AutoMovieMotionHumanBaseball.INCLINED
        : AutoMovieEngineMath.bracketedBisection(
            outside,
            0,
            AutoMovieMotionHumanBaseball.INCLINED,
            tolerance,
          );
    const together: IAutoMovieMotionHumanArmPlanned.ITogether =
      humanArmPlannedTogether(context.handover, true, context.tempo);
    return [
      crouch(depth, inclination),
      ...placed(
        "left",
        (
          posture: IAutoMovieMotionHumanPosture,
          _t: number,
        ): IAutoMovieMotionHumanPlaced.IWristPlace => glove(posture),
        "flat",
        "forward",
        together,
      ),
      ...placed(
        "right",
        (
          posture: IAutoMovieMotionHumanPosture,
          _t: number,
        ): ReturnType<IAutoMovieMotionHumanPlaced.IArm["place"]> => ({
          point: raised(posture),
          facing: { x: 0, y: -1, z: 0 },
        }),
        "flat",
        "forward",
        together,
      ),
    ];
  };
}

/*
 * The `groundBall` of `baseball.plan`, built from what that plan prepared.
 */
export namespace baseballGroundBall {
  /*
   * What `baseball.plan` prepared for its `groundBall`.
   */
  export interface IPrepared {
    /*
     * The `local` `baseball.plan` prepared.
     */
    local: (
      posture: IAutoMovieMotionHumanPosture,
      v: IAutoMovieVector3,
    ) => IAutoMovieVector3;

    /*
     * The `entry` `baseball.plan` prepared.
     */
    entry: IAutoMovieMotionHumanPosture;

    /*
     * The `arm` `baseball.plan` prepared.
     */
    arm: number;

    /*
     * The `body` `baseball.plan` prepared.
     */
    body: IAutoMovieMotionHumanActionContext["body"];

    /*
     * The `m` `baseball.plan` prepared.
     */
    m: IAutoMovieMotionHumanActionContext["body"]["measure"];

    /*
     * The `modifiers` `baseball.plan` prepared.
     */
    modifiers: IAutoMovieMotionManner.IModifiers;

    /*
     * The `context` `baseball.plan` prepared.
     */
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBaseball.IParams>;

    /*
     * The `crouch` `baseball.plan` prepared.
     */
    crouch: (
      depth: number,
      pitch: number,
      legs?: readonly AutoMovieHumanSide[],
    ) => IAutoMovieMotionHumanPrimitive;

    /*
     * The `placed` `baseball.plan` prepared.
     */
    placed: (
      side: AutoMovieHumanSide,
      place: IAutoMovieMotionHumanPlaced.IArm["place"],
      shape: IAutoMovieMotionHumanHand.Shape,
      bend: IAutoMovieMotionHumanPlaced.IArm["bend"],
      together?: IAutoMovieMotionHumanArmPlanned.ITogether,
    ) => IAutoMovieMotionHumanPrimitive[];
  }
}
