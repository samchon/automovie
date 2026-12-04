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

import { humanArmPlannedTogether } from "../../compose/internal/humanArmPlannedTogether";
import { prepareHumanPlacedShoulders } from "../../compose/internal/prepareHumanPlacedShoulders";
import { prepareHumanPlacedWrist } from "../../compose/internal/prepareHumanPlacedWrist";
import { prepareHumanTrunkPoseFooting } from "../../internal/trunk-pose/prepareHumanTrunkPoseFooting";
import { prepareHumanTrunkPosePlanted } from "../../internal/trunk-pose/prepareHumanTrunkPosePlanted";
import { prepareHumanTrunkPoseSunk } from "../../internal/trunk-pose/prepareHumanTrunkPoseSunk";
import { prepareHumanTrunkResolve } from "../../internal/trunk-pose/prepareHumanTrunkResolve";
import { exerciseDrop } from "../../internal/workout-planning/exerciseDrop";
import { HUMAN_BONES_SHOULDERS } from "../../internal/body-kinematics/HUMAN_BONES_SHOULDERS";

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
): IAutoMovieMotionHumanPrimitive[] {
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
    ahead: distance,
    reach,
    maximumPitch,
  }: baseballGroundBall.IPrepared = prepared;
  // The glove on the floor ahead of the shoulders, open forward and up with the fingers down.
  const front: IAutoMovieVector3 = local({ x: 0, y: 0, z: 1 });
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
    distance * arm,
  );
  const shoulders = prepareHumanPlacedShoulders(body);
  function prepareGlovePoint(
    up: number,
  ): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
    const height: number = up * arm;
    return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add({ ...shoulders(posture), y: height }, ahead);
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
  const depth: number = exerciseDrop(m, "parallel");
  const planted: IAutoMovieMotionHumanPosture = prepareHumanTrunkPosePlanted(
    body,
    ["left", "right"],
  )(prepareHumanTrunkPoseFooting(body)(entry), entry);
  const sunk = prepareHumanTrunkPoseSunk(body);
  const nominalDepth: number = depth * modifiers.extent;
  const reachSquared: number = (reach * arm) ** 2;
  const read: ReturnType<typeof prepareHumanTrunkResolve> =
    prepareHumanTrunkResolve(body, HUMAN_BONES_SHOULDERS);
  const wristFromPalm: IAutoMovieVector3 = prepareHumanPlacedWrist(body, "left")(
    {
      point: { x: 0, y: low * arm, z: 0 },
      facing,
      forward: fingers,
    },
  );
  const offset: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    wristFromPalm,
    ahead,
  );
  function outside(pitch: number): boolean {
    const bones: ReturnType<typeof read> = read(
      sunk(planted, nominalDepth, pitch, 0),
    );
    const left: IAutoMovieVector3 =
      bones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition;
    const mid: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
      left,
      bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition,
    )(0.5);
    const wrist: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      { ...mid, y: 0 },
      offset,
    );
    const span: number =
      reachSquared -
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
    : outside(maximumPitch)
      ? maximumPitch
      : AutoMovieEngineMath.bracketedBisection(
          outside,
          0,
          maximumPitch,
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
    local: (v: IAutoMovieVector3) => IAutoMovieVector3;

    /** Glove lead in arm lengths. */
    ahead: number;

    /** Reach in arm lengths. */
    reach: number;

    /** Upper end of the pitch search in degrees. */
    maximumPitch: number;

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
