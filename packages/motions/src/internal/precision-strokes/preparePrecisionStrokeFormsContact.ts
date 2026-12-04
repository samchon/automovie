import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import type { FitClearArmPoseVerdict } from "../../compose/internal/FitClearArmPoseVerdict";
import { prepareFitClearArmPose } from "../../compose/internal/prepareFitClearArmPose";
import { prepareHumanTrunkPoseFooting } from "../trunk-pose/prepareHumanTrunkPoseFooting";
import { prepareStandPosture } from "../../compose/locomotion/prepareStandPosture";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { prepareStrikingHeldGoal } from "../striking-held/prepareStrikingHeldGoal";
import { prepareTurnedStrikingBlade } from "../striking-blade/prepareTurnedStrikingBlade";
import { prepareStrikingSupportGoal } from "../striking-held/prepareStrikingSupportGoal";
import { type IPrecisionStrokeToolStrokeTool } from "./precisionStrokeTool";
import { prepareAddressPrecisionStroke } from "./prepareAddressPrecisionStroke";
import { TRAJECTORY_PRECISION_STROKE_GRASP } from "./trajectoryPrecisionStroke";
import type { IPrecisionStrokeFormsAddress } from "./IPrecisionStrokeFormsAddress";
import type { IPrecisionStrokeFormsForm } from "./IPrecisionStrokeFormsForm";
import { precisionStrokeFormsHanded } from "./precisionStrokeFormsHanded";
import { preparePrecisionStrokeFormsSwing } from "./preparePrecisionStrokeFormsSwing";

/*
 * The planner's verdict on a stroke's contact pose from one stance: the quiet
 * stance there, turned toward the shot by the row's turn and hinged to the
 * grip as the stroke turns and hinges it at the contact, with the striking
 * hand holding the tool on its swing's contact frame (`swing`) and a second
 * hand on the handle where one grips it.
 * Parameter props: The address asked.
 * Parameter form: The row's form.
 * Parameter stroke: The stroke's tool.
 * Parameter contacted: Where the working point meets the ball, world metres.
 * Parameter direction: The shot's horizontal direction, unit.
 * Parameter at: The stance's floor point, world metres.
 * Returns: The planner's verdict (`fitClearArmPose`).
 */
export function preparePrecisionStrokeFormsContact(
  props: IPrecisionStrokeFormsAddress,
  form: IPrecisionStrokeFormsForm,
  stroke: IPrecisionStrokeToolStrokeTool,
  contacted: IAutoMovieVector3,
  direction: IAutoMovieVector3,
): (at: IAutoMovieVector3) => FitClearArmPoseVerdict {
  const sign: number = precisionStrokeFormsHanded(form, props.side);
  const other: AutoMovieHumanSide = props.side === "right" ? "left" : "right";
  const upperArm: number =
    props.side === "left"
      ? AutoMovieEngineBoneIndex.leftUpperArm
      : AutoMovieEngineBoneIndex.rightUpperArm;
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(props.body);
  const read: ReturnType<typeof preparePoseBones> = preparePoseBones(
    props.body,
  );
  const strike: ReturnType<typeof prepareStrikingHeldGoal> =
    prepareStrikingHeldGoal(props, stroke.tool, 0);
  const hang: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
    AutoMovieMotionHumanBend.prepareHang(props.body, props.side);
  const supportGoal: ReturnType<typeof prepareStrikingSupportGoal> | undefined =
    stroke.support === null
      ? undefined
      : prepareStrikingSupportGoal(props.body, stroke.tool);
  const standAt: ReturnType<typeof prepareStandPosture> = prepareStandPosture(
    props.body,
  );
  const footing: ReturnType<typeof prepareHumanTrunkPoseFooting> =
    prepareHumanTrunkPoseFooting(props.body);
  const turned: ReturnType<typeof prepareTurnedStrikingBlade> =
    prepareTurnedStrikingBlade(sign * form.turn);
  const fitClear: ReturnType<typeof prepareFitClearArmPose> =
    prepareFitClearArmPose({
      body: props.body,
      side: props.side,
      ...(stroke.support === null
        ? {}
        : { second: other, grasp: TRAJECTORY_PRECISION_STROKE_GRASP }),
    });
  return (at: IAutoMovieVector3): FitClearArmPoseVerdict => {
    const stance: IAutoMovieMotionHumanPosture = standAt(at, props.yaw);
    // The swing as the stroke lays it from this stance (`prepareSwing`), its
    // grip judged at the contact with the row's turn.
    const path: (
      ratio: number,
    ) => IAutoMovieMotionHumanStrikingHeld.IHandFrame = preparePrecisionStrokeFormsSwing({
      body: props.body,
      form,
      side: props.side,
      tool: stroke.tool,
      contact: contacted,
      direction,
      entry: stance,
      shoulder: read(resolve(stance).pose)[upperArm]!.worldPosition,
    });
    const hinge: ReturnType<typeof prepareAddressPrecisionStroke> =
      prepareAddressPrecisionStroke(
        props.body,
        stance,
        footing(stance),
        props.side,
        path(1).point,
        undefined,
        0,
        Infinity,
      );
    const frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame = path(1);
    const posture: IAutoMovieMotionHumanPosture = hinge(turned(stance), 1);
    const striking: IAutoMovieHumanLimbGoal = strike(frame, hang(posture));
    const supporting: IAutoMovieHumanLimbGoal | undefined =
      supportGoal === undefined || stroke.support === null
        ? undefined
        : supportGoal(posture, frame, stroke.support);
    return fitClear({
      posture: {
        ...posture,
        limbs: {
          ...posture.limbs,
          ...(props.side === "left"
            ? { leftArm: striking }
            : { rightArm: striking }),
          ...(supporting === undefined
            ? {}
            : other === "left"
              ? { leftArm: supporting }
              : { rightArm: supporting }),
        },
      },
    });
  };
}
