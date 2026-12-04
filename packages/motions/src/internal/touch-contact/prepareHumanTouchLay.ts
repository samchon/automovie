import { prepareHumanTouchRegionReader } from "./prepareHumanTouchRegionReader";
import { prepareHumanTouchLimbAxis } from "./prepareHumanTouchLimbAxis";
import { prepareHumanTouchLimbOthers } from "./prepareHumanTouchLimbOthers";
import { AutoMovieEngineVector3, AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanTouch,
  IAutoMovieResolvedBones,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieMotionHumanTouchForm,
  AutoMovieHumanSide,
  IAutoMovieMotionTarget,
  IAutoMovieVector3,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieHumanLimbGoal,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import { prepareMotionHumanAuditDepths } from "../../audit/internal/prepareMotionHumanAuditDepths";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { HUMAN_TOUCH_FORM_FORMS } from "../../compose/internal/HUMAN_TOUCH_FORM_FORMS";
import { motionManner } from "../../compose/internal/motionManner";
import { prepareHumanTouchEffectorGoal } from "../touch-placement/prepareHumanTouchEffectorGoal";
import { prepareHumanTouchFormTangent } from "../touch-placement/prepareHumanTouchFormTangent";
import { prepareLayHumanTouchPath } from "../touch-placement/prepareLayHumanTouchPath";
import { listResolvedBones } from "../../posture/internal/listResolvedBones";
import { prepareHumanColliderPlacement } from "../../posture/internal/prepareHumanColliderPlacement";
import type { LayHumanTouch } from "./LayHumanTouch";
import type { IHumanTouchLaid } from "./IHumanTouchLaid";

/**
 * How a touch lays its hand on its region: its along axis on the arm's own
 * direction across the region (`layHumanTouchPath`), or the
 * forefinger end on (`reach`), and the tangent its travel runs on: the row's,
 * else `up`. A hand on the performer's own region whose travel up and down
 * sinks it into another part of the body travels across instead when that
 * sinks it less, as a person rubs a nape side to side: rubbed up and down its
 * 48 mm, the hand went 39.6 mm into the upper back at the foot of the stroke,
 * and rubbed across the nape not at all.
 * Parameter context: The touch's context: the body, the entry and the row's kind,
 * manner, tangent, touching surface and elbow.
 * Parameter bones: The entry's resolved bones.
 * Parameter effector: The touching surface.
 * Parameter placed: The touch's region reader (`touchRegion.prepareReader`).
 * Returns: Each hand's lay and travel's tangent, given the hand and its
 * target.
 */
export function prepareHumanTouchLay(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTouch.IParams>,
  bones: IAutoMovieResolvedBones,
  effector: IAutoMovieMotionHumanTouchEffector.IEffector,
  placed: ReturnType<typeof prepareHumanTouchRegionReader>,
): LayHumanTouch {
  const p: IAutoMovieMotionHumanTouch.IParams = context.params;
  const travel: number =
    HUMAN_TOUCH_FORM_FORMS[p.kind ?? "pat"].travel *
    context.body.measure.hand *
    motionManner(context, p.manner).extent;
  const tangent: IAutoMovieMotionHumanTouchForm.Tangent = p.tangent ?? "up";
  const reach: boolean = p.effector === "forefinger";
  const axisOf: ReturnType<typeof prepareHumanTouchLimbAxis> =
    prepareHumanTouchLimbAxis(context);
  // The other parts of the touched body, read for each hand.
  const othersOf: Record<
    AutoMovieHumanSide,
    ReturnType<typeof prepareHumanTouchLimbOthers>
  > = {
    left: prepareHumanTouchLimbOthers(context, bones, "left"),
    right: prepareHumanTouchLimbOthers(context, bones, "right"),
  };
  return (
    side: AutoMovieHumanSide,
    target: IAutoMovieMotionTarget,
  ): IHumanTouchLaid => {
    // A hand laid on another person's limb lies along it (`limb`): a flat
    // hand across a curved segment sinks its fingers into it.
    const limb: IAutoMovieVector3 | undefined =
      reach || target.kind !== "person" ? undefined : axisOf(target);
    const laid: IHumanTouchLaid =
      limb === undefined
        ? { lay: reach ? "reach" : "arm", tangent }
        : { lay: "limb", tangent, axis: limb };
    if (
      reach ||
      (target.kind !== "self" && target.kind !== "person") ||
      p.tangent !== undefined ||
      effector.tool !== undefined ||
      travel === 0
    )
      return laid;
    // The travel's tangent is the one along which the hand sinks least
    // into the other parts: the performer's own, or the partner's.
    return {
      ...laid,
      tangent: prepareRubbed(
        context.body,
        context.entry.posture,
        side,
        effector,
        travel,
        p.elbow,
      )(
        othersOf[side](target),
        placed(target, false)(context.entry.posture, 0),
      ),
    };
  };
}

/*
 * The alternatives of `RubbedPlace`'s site.
 */
type RubbedPlace = "point" | "normal";

/*
 * The tangent a hand on the performer's own region travels on
 * (`touchHold.prepareLay`).
 * Parameter body: The body.
 * Parameter posture: The posture the touch is entered from.
 * Parameter side: The touching hand.
 * Parameter effector: The touching surface.
 * Parameter travel: The travel, metres.
 * Parameter elbow: The row's elbow.
 * Returns: For the other parts the hand must not sink into and the place it
 * lies on, the tangent.
 */
function prepareRubbed(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  effector: IAutoMovieMotionHumanTouchEffector.IEffector,
  travel: number,
  elbow: IAutoMovieMotionHumanTouch.IParams["elbow"],
): (
  parts: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  place: Pick<IAutoMovieMotionHumanTarget.IPlace, RubbedPlace>,
) => IAutoMovieMotionHumanTouchForm.Tangent {
  const model: IAutoMovieMotionHumanAuditTangleModel.IModel = body.tangle;
  const part: IAutoMovieMotionHumanAuditTangleModel.IPart | undefined =
    model.parts.find(
      (part: IAutoMovieMotionHumanAuditTangleModel.IPart): boolean =>
        part.bone === `${side}Hand`,
    );
  if (part === undefined)
    return (): IAutoMovieMotionHumanTouchForm.Tangent => "up";
  const { bone, probes } = part;
  const hang: IAutoMovieVector3 =
    AutoMovieMotionHumanBend.prepareHang(body, side)(posture);
  const alongOf = prepareLayHumanTouchPath(body, side, elbow);
  const goalAt = prepareHumanTouchEffectorGoal(body, side, effector);
  const placeHand = prepareHumanColliderPlacement(body);
  const tangentOf = {
    up: prepareHumanTouchFormTangent("up", side),
    across: prepareHumanTouchFormTangent("across", side),
  };
  return (
    parts: readonly IAutoMovieMotionHumanColliders.IPlaced[],
    place: Pick<IAutoMovieMotionHumanTarget.IPlace, RubbedPlace>,
  ): IAutoMovieMotionHumanTouchForm.Tangent => {
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      place.normal,
    );
    const depths = parts.map((part) =>
      prepareMotionHumanAuditDepths(part.shapes)(part),
    );
    // How deep the hand goes into the other parts at the ends and the middle
    // of its travel on a tangent, laid along the arm's direction as the
    // stroke's goal lays it there.
    function sink(tangent: IAutoMovieMotionHumanTouchForm.Tangent): number {
      const way: IAutoMovieVector3 = tangentOf[tangent](normal, posture.yaw);
      const along: IAutoMovieVector3 = alongOf(
        posture,
        place.point,
        normal,
        way,
      );
      let deepest: number = 0;
      for (const ratio of SWEEP) {
        const goal: IAutoMovieHumanLimbGoal = goalAt(
          AutoMovieEngineVector3.add(
            place.point,
            AutoMovieEngineVector3.scale(way, ratio * travel),
          ),
          normal,
          along,
          hang,
        );
        const posed: IAutoMovieMotionHumanColliders.IPlaced[] =
          placeHand(
            listResolvedBones([
              {
                bone,
                worldPosition: goal.point,
                worldRotation: goal.rotation!,
              } as IAutoMovieResolvedBone,
            ]),
          );
        for (const at of posed)
          for (const depthOf of depths)
            for (const depth of depthOf(probes, at))
              deepest = Math.max(deepest, depth);
      }
      return deepest;
    }
    const up: number = sink("up");
    return up > AutoMovieEngineFilmTolerance.SELF && sink("across") < up
      ? "across"
      : "up";
  };
}

/*
 * Where along its travel the hand is read, shares of the travel each way.
 */
const SWEEP: readonly number[] = [-1, -0.5, 0, 0.5, 1];
