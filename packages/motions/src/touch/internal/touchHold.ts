import { listResolvedBones } from "../../posture/internal/listResolvedBones";
import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionHumanTouch,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieMotionHumanTouchForm,
  IAutoMovieMotionHumanTouchSite,
  IAutoMovieMotionTarget,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuditTangleModel } from "../../audit/internal/AutoMovieMotionHumanAuditTangleModel";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { humanTouchEffectorGoal } from "../../compose/internal/humanTouchEffectorGoal";
import { HUMAN_TOUCH_FORM_FORMS } from "../../compose/internal/HUMAN_TOUCH_FORM_FORMS";
import { humanTouchFormTangent } from "../../compose/internal/humanTouchFormTangent";
import { layHumanTouchPath } from "../../compose/internal/layHumanTouchPath";
import { motionManner } from "../../compose/internal/motionManner";
import { HumanPerception } from "../../law/internal/HumanPerception";
import { StrikingBody } from "../../striking/internal/StrikingBody";
import { touchHoldRests } from "./touchHoldRests";
import { touchLimb } from "./touchLimb";
import { touchRegion } from "./touchRegion";
import { humanColliderBones } from "../../posture/internal/humanColliderBones";
import { HumanColliderPlacement } from "../../posture/internal/HumanColliderPlacement";

/*
 * How a touch reads the person it touches: as perceived on the way to them, and
 * as they are while the hand is on them.
 *
 * Before the hand arrives (`ready`) and after it leaves (`relax`), the partner
 * is a tracked person, read where the performer saw them a reaction time
 * earlier (`HumanPerception.REACTION`). Between, the hand lies on the partner's
 * body and rides it, as the hand of a clinch, a carry or a handshake does, so
 * the partner's region and colliders are read where the partner was a held
 * limb's feedback delay before (`HumanPerception.HELD`): the hand follows the
 * partner by touch, not by sight, and two people each with a hand on the other
 * would otherwise each read the posture the other is still solving. Read as
 * perceived, the palm of a shove trailed the chest it pushed by up to 0.2 m as
 * the receiver staggered away; felt, it trails by the chest's travel over the
 * feedback delay. The hold is half open, from `ready` up to, not including,
 * `relax` (`prepareHolding`), so a read at `ready` is felt and one at `relax`
 * is perceived. The plan's own reads of the arrival (`preparePerceived`, the
 * instant a touch plans its clearing trajectory against) are still perceived at
 * its start, so a trajectory planned on the way never reads the partner at a
 * contact still to come.
 */
export namespace touchHold {
  /*
   * Whether the hand lies on its region at a time.
   * Parameter clock: The touch's clock.
   * Returns: For a time since the action's start, true from `ready` up to,
   * not including, `relax`.
   */
  export function prepareHolding(
    clock: IAutoMovieMotionClock,
  ): (t: number) => boolean {
    const ready: number = clock.time("ready");
    const relax: number = clock.time("relax");
    return (t: number): boolean => ready <= t && t < relax;
  }

  /*
   * The context whose aim reads a person as they are, for the hold.
   * Parameter context: The action's context.
   * Returns: The same context with a person's region placed on their bones a
   * held limb's feedback delay before the second; every other target aimed as
   * before.
   */
  export function prepareFelt<
    Context extends Pick<IAutoMovieMotionHumanActionContext, Felt>,
  >(context: Context): Context {
    return {
      ...context,
      prepareAim: (
        target: IAutoMovieMotionTarget,
      ): ((t: number) => IFeltResult) => {
        if (target.kind !== "person") return context.prepareAim(target);
        const other: IAutoMovieMotionHumanPerformerReader = context.performer(
          target.subject,
        );
        const bone: AutoMovieHumanoidBone =
          other.body.surfaces.regions[target.region].bone;
        return (t: number): IFeltResult =>
          StrikingBody.region(
            other.body,
            other.bones(t - HumanPerception.HELD, [bone]),
            target.region,
          );
      },
    };
  }

  /*
   * A region read as perceived outside the hold and as felt inside it.
   * Parameter clock: The touch's clock.
   * Parameter perceived: The region as the touch reads it on the way.
   * Parameter held: The region as the touch reads it while the hand is on it.
   * Returns: The region at a posture and a time since the action's start.
   */
  export function prepareRegion(
    clock: IAutoMovieMotionClock,
    perceived: IAutoMovieMotionHumanTouch.ITouch["region"],
    held: IAutoMovieMotionHumanTouch.ITouch["region"],
  ): IAutoMovieMotionHumanTouch.ITouch["region"] {
    const holding: (t: number) => boolean = prepareHolding(clock);
    return (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
      projection?: Parameters<IAutoMovieMotionHumanTouch.ITouch["region"]>[2],
    ): IAutoMovieMotionHumanTouchSite.IFrame =>
      holding(t)
        ? held(posture, t, projection)
        : perceived(posture, t, projection);
  }

  /*
   * The partner's colliders a touch keeps its arm clear of, and the ones it
   * lays the hand on: the segments of the bone that carries the touched region
   * and of the bones jointed to it (`HumanPosture.IGoal.rests`), whose surfaces
   * a hand laid on the region meets, apart from the rest
   * (`HumanPosture.IGoal.clear`).
   * Parameter context: The action's context.
   * Parameter target: The partner and the region the hand is laid on.
   * Parameter clock: The touch's clock.
   * Returns: The colliders at a time since the action's start, `clear` and
   * `rests`: where the partner was a feedback delay before during the hold,
   * where the performer saw them a reaction time earlier otherwise.
   */
  export function prepareOthers(
    context: Pick<IAutoMovieMotionHumanActionContext, OthersContext>,
    target: IPerceivedTarget,
    clock: IAutoMovieMotionClock,
  ): (posture: IAutoMovieMotionHumanPosture, t: number) => IPerceivedResult2 {
    const partner: IAutoMovieMotionHumanPerformerReader = context.performer(
      target.subject,
    );
    const resting: ReturnType<typeof touchHoldRests> = touchHoldRests(
      partner.body,
      target.region,
      context.body.measure.hand,
    );
    const requested: readonly AutoMovieHumanoidBone[] = humanColliderBones(
      partner.body,
    );
    const holding: (t: number) => boolean = prepareHolding(clock);
    return (_: IAutoMovieMotionHumanPosture, t: number): IPerceivedResult2 => {
      const bones: ReturnType<typeof partner.bones> = partner.bones(
        context.offset +
          t -
          (holding(t) ? HumanPerception.HELD : HumanPerception.REACTION),
        requested,
      );
      const placed: IAutoMovieMotionHumanColliders.IPlaced[] =
        HumanColliderPlacement(partner.body, bones);
      const rests: (
        segment: IAutoMovieMotionHumanColliders.IPlaced,
      ) => boolean = resting(bones);
      const clear: IAutoMovieMotionHumanColliders.IPlaced[] = [];
      const lying: IAutoMovieMotionHumanColliders.IPlaced[] = [];
      for (const segment of placed)
        (rests(segment) ? lying : clear).push(segment);
      return { clear, rests: lying };
    };
  }

  /*
   * The region and the colliders of a touch of a person as its plan perceives
   * them: where the performer saw the person when the touch starts, a reaction
   * time behind its `start`, whatever second the plan reads them at, so no plan
   * reads the person ahead of the second it is made at
   * (`IAutoMovieMotionHumanArmCarry.ICarry.perceived`).
   * Parameter context: The action's context.
   * Parameter target: The person and the region the hand is laid on.
   * Parameter clock: The touch's clock.
   * Parameter perceived: The region as the touch reads it on the way.
   * Returns: The region and the colliders at the touch's start, at any posture
   * and second.
   */
  export function preparePerceived(
    context: Pick<IAutoMovieMotionHumanActionContext, PerceivedContext>,
    target: IPerceivedTarget,
    clock: IAutoMovieMotionClock,
    perceived: IAutoMovieMotionHumanTouch.ITouch["region"],
  ): IPerceivedResult {
    const start: number = clock.time("start");
    const colliders: ReturnType<typeof prepareOthers> = prepareOthers(
      context,
      target,
      clock,
    );
    return {
      region: (
        posture: IAutoMovieMotionHumanPosture,
        _t: number,
        projection?: Parameters<IAutoMovieMotionHumanTouch.ITouch["region"]>[2],
      ): IAutoMovieMotionHumanTouchSite.IFrame =>
        perceived(posture, start, projection),
      others: (posture: IAutoMovieMotionHumanPosture): IPerceivedResult2 =>
        colliders(posture, start),
    };
  }

  /*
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
  export function prepareLay(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTouch.IParams>,
    bones: IAutoMovieResolvedBones,
    effector: IAutoMovieMotionHumanTouchEffector.IEffector,
    placed: ReturnType<typeof touchRegion.prepareReader>,
  ): Lay {
    const p: IAutoMovieMotionHumanTouch.IParams = context.params;
    const travel: number =
      HUMAN_TOUCH_FORM_FORMS[p.kind ?? "pat"].travel *
      context.body.measure.hand *
      motionManner(context, p.manner).extent;
    const tangent: IAutoMovieMotionHumanTouchForm.Tangent = p.tangent ?? "up";
    const reach: boolean = p.effector === "forefinger";
    const axisOf: ReturnType<typeof touchLimb.prepareAxis> =
      touchLimb.prepareAxis(context);
    // The other parts of the touched body, read for each hand.
    const othersOf: Record<
      AutoMovieHumanSide,
      ReturnType<typeof touchLimb.prepareOthers>
    > = {
      left: touchLimb.prepareOthers(context, bones, "left"),
      right: touchLimb.prepareOthers(context, bones, "right"),
    };
    return (
      side: AutoMovieHumanSide,
      target: IAutoMovieMotionTarget,
    ): ILaid => {
      // A hand laid on another person's limb lies along it (`limb`): a flat
      // hand across a curved segment sinks its fingers into it.
      const limb: IAutoMovieVector3 | undefined =
        reach || target.kind !== "person"
          ? undefined
          : axisOf(target);
      const laid: ILaid =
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
   * What a touch lays its effector's along axis on: the arm, the reach or a
   * partner's limb.
   */
  export type Lying = "arm" | "reach" | "limb";

  /*
   * Each hand's lay, given the hand and its target (`lay`).
   */
  export type Lay = (
    side: AutoMovieHumanSide,
    target: IAutoMovieMotionTarget,
  ) => ILaid;

  /*
   * How a touch lays its hand (`lay`).
   */
  export interface ILaid {
    /*
     * What the effector's along axis lies on
     * (`AutoMovieMotionHumanTouch.ITouch.lay`).
     */
    lay: Lying;

    /*
     * With `limb`, the touched limb's long axis, world.
     */
    axis?: IAutoMovieVector3;

    /*
     * The travel's tangent.
     */
    tangent: IAutoMovieMotionHumanTouchForm.Tangent;
  }
}

/*
 * The record of `IPerceivedResult2`'s site.
 */
type IPerceivedResult2 = {
  clear: IAutoMovieMotionHumanColliders.IPlaced[];
  rests: IAutoMovieMotionHumanColliders.IPlaced[];
};

/*
 * The record of `IPerceivedResult`'s site.
 */
type IPerceivedResult = {
  region: IAutoMovieMotionHumanTouch.ITouch["region"];
  others: (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IPerceivedResult2;
};

/*
 * The record of `IPerceivedTarget`'s site.
 */
type IPerceivedTarget = { subject: string; region: AutoMovieHumanoidRegion };

/*
 * The alternatives of `PerceivedContext`'s site.
 */
type PerceivedContext = "performer" | "start" | "body";

/*
 * The alternatives of `OthersContext`'s site.
 */
type OthersContext = "performer" | "start" | "body";

/*
 * The record of `IFeltResult`'s site.
 */
type IFeltResult = { point: IAutoMovieVector3; normal: IAutoMovieVector3 };

/*
 * The alternatives of `Felt`'s site.
 */
type Felt = "prepareAim" | "performer";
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
  const hand: IAutoMovieMotionHumanAuditTangleModel.IPart | undefined =
    model.parts.find(
      (part: IAutoMovieMotionHumanAuditTangleModel.IPart): boolean =>
        part.bone === `${side}Hand`,
    );
  if (hand === undefined)
    return (): IAutoMovieMotionHumanTouchForm.Tangent => "up";
  const hang: IAutoMovieVector3 = AutoMovieMotionHumanBend.hang(
    body,
    posture,
    side,
  );
  return (
    parts: readonly IAutoMovieMotionHumanColliders.IPlaced[],
    place: Pick<IAutoMovieMotionHumanTarget.IPlace, RubbedPlace>,
  ): IAutoMovieMotionHumanTouchForm.Tangent => {
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      place.normal,
    );
    // How deep the hand goes into the other parts at the ends and the middle
    // of its travel on a tangent, laid along the arm's direction as the
    // stroke's goal lays it there.
    function sink(tangent: IAutoMovieMotionHumanTouchForm.Tangent): number {
      const way: IAutoMovieVector3 = humanTouchFormTangent(
        normal,
        posture.yaw,
        tangent,
        side,
      );
      const along: IAutoMovieVector3 = layHumanTouchPath(
        body,
        posture,
        side,
        place.point,
        normal,
        way,
        elbow,
      );
      let deepest: number = 0;
      for (const share of SWEEP) {
        const goal: IAutoMovieHumanLimbGoal = humanTouchEffectorGoal(
          body,
          side,
          effector,
          AutoMovieEngineVector3.add(
            place.point,
            AutoMovieEngineVector3.scale(way, share * travel),
          ),
          normal,
          along,
          hang,
        );
        const posed: IAutoMovieMotionHumanColliders.IPlaced[] =
          HumanColliderPlacement(
            body,
            listResolvedBones([
              {
                bone: hand.bone,
                worldPosition: goal.point,
                worldRotation: goal.rotation!,
              } as IAutoMovieResolvedBone,
            ]),
          );
        for (const at of posed)
          for (const part of parts)
            for (const depth of AutoMovieMotionHumanAuditTangleModel.depths(
              hand.probes,
              at,
              part,
            ))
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
