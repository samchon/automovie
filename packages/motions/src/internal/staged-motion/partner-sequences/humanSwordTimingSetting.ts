import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanBend } from "../../../authoring/AutoMovieMotionHumanBend";
import { preparePoseBones } from "../../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../../posture/internal/prepareResolveHumanPosture";
import { prepareStrikingHeldGoal } from "../../striking-held/prepareStrikingHeldGoal";
import { humanSwordTimingTravel } from "./humanSwordTimingTravel";

/*
 * How far the arm travels as it sets from the entry hold to the path's start,
 * metres: the greater of the tool's travel (`travel`) and the elbow's, read
 * once on the two fitted arms, the entry's as it stands and the start's on
 * the entry's body with its elbow hinted from the landing's carried with the
 * hand, so a setting that swings the elbow from the hold's arm to the
 * landing's takes as long as the arm needs.
 */
export function humanSwordTimingSetting(
  context: Pick<IAutoMovieMotionHumanActionContext, SettingContext>,
  tool: IAutoMovieMotionHumanStrikingHeld.ITool,
  entered: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
  start: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
  landed: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
  posture: IAutoMovieMotionHumanPosture,
): number {
  const side: AutoMovieHumanSide = tool.side;
  const left: boolean = side === "left";
  const elbows: readonly AutoMovieHumanoidBone[] = [
    left ? "leftLowerArm" : "rightLowerArm",
  ];
  const elbow: number = left
    ? AutoMovieEngineBoneIndex.leftLowerArm
    : AutoMovieEngineBoneIndex.rightLowerArm;
  const readElbow = preparePoseBones(context.body, elbows);
  const goalAt: ReturnType<typeof prepareStrikingHeldGoal> =
    prepareStrikingHeldGoal(context, tool, 0);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(context.body);
  const elbowOf = (
    on: IAutoMovieMotionHumanPosture,
    frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
    bend: IAutoMovieVector3,
  ): IAutoMovieVector3 =>
    readElbow(
      resolve({
        ...on,
        limbs: left
          ? { ...on.limbs, leftArm: goalAt(frame, bend) }
          : { ...on.limbs, rightArm: goalAt(frame, bend) },
      }).pose,
    )[elbow]!.worldPosition;
  const landedElbow: IAutoMovieVector3 = elbowOf(
    posture,
    landed,
    AutoMovieMotionHumanBend.prepareHang(context.body, side)(posture),
  );
  const startElbow: IAutoMovieVector3 = elbowOf(
    context.entry.posture,
    start,
    AutoMovieEngineVector3.add(
      landedElbow,
      AutoMovieEngineVector3.subtract(start.point, landed.point),
    ),
  );
  return Math.max(
    humanSwordTimingTravel(tool, entered, start),
    AutoMovieEngineVector3.distance(
      readElbow(context.entry.pose)[elbow]!.worldPosition,
      startElbow,
    ),
  );
}

/*
 * The alternatives of `SettingContext`'s site.
 */
type SettingContext = "body" | "entry";
