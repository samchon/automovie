import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAidWalk,
  IAutoMovieMotionHumanApproach,
  IAutoMovieMotionHumanHandrimStroke,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanScene,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../chain/AutoMovieMotionHumanChainCore";
import { planHumanAction } from "../../internal/action-preparation/planHumanAction";
import { prepareHumanPlan } from "../../internal/action-preparation/prepareHumanPlan";
import { AutoMovieMotionHumanEveryday } from "../../everyday/AutoMovieMotionHumanEveryday";
import { approach } from "../../everyday/internal/approach";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanAidWalk } from "../../internal/mobility-aids/support-steps/HumanAidWalk";
import { HumanHandrimStroke } from "../../internal/mobility-aids/handrim/HumanHandrimStroke";
import { humanTravelLeafOpenDoor } from "../../internal/door-traversal/HumanTravelLeaf";
import type { IHumanTravelDoorWayWay } from "../../internal/door-traversal/humanTravelDoorWay";
import {
  prepareHumanTravelDoorWay,
} from "../../internal/door-traversal/prepareHumanTravelDoorWay";

/*
 * Mobility aids in shared everyday spaces: a manual wheelchair through a
 * declared doorway, and a cane, crutch or walker route with a pause and
 * optional help. Body, aid and helper stay independent fixtures; the scene
 * keeps their relationship. Doorway clearance follows the swept width of the
 * rolling chair with its pushing hands (wheelchair doorway experiments,
 * J-STAGE aija 82:905 and fst 24:121): the opening must hold both wheels'
 * handrims plus a forearm and the authored margin on each side.
 */
export namespace sceneMobility {
  /*
   * The first stroke of a wheelchair route: it admits the chair through the
   * named opening before the stroke is planned. The rim span is read where the
   * chair stands as the stroke starts; a hand that holds a prop cannot push.
   */
  export const wheelchairDoorway: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanScene.IWheelchairDoorway> =
    {
      name: "wheelchairDoorway",
      interrupts: HumanHandrimStroke.interrupts,
      ...(HumanHandrimStroke.yields === undefined
        ? {}
        : { yields: HumanHandrimStroke.yields }),
      plan: (
        context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanScene.IWheelchairDoorway>,
      ): IAutoMovieMotionHumanActionPlan => {
        const {
          through,
          aperture,
          margin,
          ...stroke
        }: IAutoMovieMotionHumanScene.IWheelchairDoorway = context.params;
        admitDoorway(context, through, aperture, margin ?? MARGIN, stroke);
        return HumanHandrimStroke.plan({ ...context, params: stroke });
      },
    };

  /*
   * A wheelchair route: a named helper opens the leaf first when the doorway
   * is held, the rider's first stroke admits the doorway after it, and the
   * further strokes follow on the chair's authored trajectory. The rider ends
   * seated at the trajectory's end for the next task.
   * Parameter chain: The rider's chain, seated on the chair.
   * Parameter route: The doorway stroke, further strokes and leaf handling.
   * Returns: The rider's chain and, for a held leaf, the helper's chain.
   */
  export function wheelchairRoute<Chain extends AutoMovieMotionHumanChainCore>(
    chain: Chain,
    route: IAutoMovieMotionHumanScene.IWheelchairRoute,
  ): IAssisted<Chain> {
    const door: string = `${route.id}/door`;
    const helper: AutoMovieMotionHumanChain | undefined =
      route.leaf.type === "held"
        ? AutoMovieMotionHumanChain.subject(route.leaf.helper).play({
            name: "openDoor",
            template: humanTravelLeafOpenDoor,
            params: {
              door: route.leaf.door,
              handle: route.leaf.handle,
              duration: route.leaf.duration,
              ...(route.leaf.hand === undefined
                ? {}
                : { hand: route.leaf.hand }),
            },
            anchor: door,
            reads: [route.leaf.door],
          })
        : undefined;
    let rider: Chain = chain.play({
      name: wheelchairDoorway.name,
      template: prepareDoorway,
      params: route.doorway,
      anchor: `${route.id}/doorway`,
      reads: [route.doorway.on],
    });
    if (helper !== undefined) rider = rider.sync({ of: door, event: "end" });
    const {
      through: _through,
      aperture: _aperture,
      margin: _margin,
      ...stroke
    }: IAutoMovieMotionHumanScene.IWheelchairDoorway = route.doorway;
    for (let i: number = 0; i < (route.strokes ?? 0); ++i)
      rider = rider.play({
        name: HumanHandrimStroke.name,
        template: prepareRimStroke,
        params: stroke,
        anchor: `${route.id}/stroke${i + 1}`,
        reads: [stroke.on],
      });
    return helper === undefined ? { actor: rider } : { actor: rider, helper };
  }

  /*
   * An aid route: one aid-walk leg, a pause standing with the aid, and an
   * optional second leg. A named helper comes to the actor's chosen side at
   * the pause and offers an open palm; the aid's fitted contacts carry into
   * whatever the actor does next.
   * Parameter chain: The actor's chain, holding the aid.
   * Parameter route: The legs, the pause and the optional helper.
   * Returns: The actor's chain and, with help, the helper's chain.
   */
  export function aidRoute<Chain extends AutoMovieMotionHumanChainCore>(
    chain: Chain,
    route: IAutoMovieMotionHumanScene.IAidRoute,
  ): IAssisted<Chain> {
    const pause: string = `${route.id}/pause`;
    let actor: Chain = chain
      .play({
        name: HumanAidWalk.name,
        template: prepareAidWalk,
        params: route.before,
        anchor: `${route.id}/before`,
        reads: [route.before.prop],
      })
      .play({
        name: "stand",
        template: AutoMovieMotionHumanEveryday.stand,
        params: { hold: route.pause, sway: 0 },
        anchor: pause,
      });
    if (route.after !== undefined)
      actor = actor.play({
        name: HumanAidWalk.name,
        template: prepareAidWalk,
        params: route.after,
        anchor: `${route.id}/after`,
        reads: [route.after.prop],
      });
    if (route.helper === undefined) return { actor };
    const helper: AutoMovieMotionHumanChain = AutoMovieMotionHumanChain.subject(
      route.helper.subject,
    )
      .play({
        name: approach.name,
        template: prepareHelperApproach,
        params: {
          target: { kind: "person", subject: chain.subject, region: "sternum" },
          at: "personal",
          from: route.helper.from,
        },
        anchor: `${route.id}/help`,
        reads: [chain.subject],
      })
      .sync({ of: pause })
      .play({
        name: "gesture",
        template: AutoMovieMotionHumanEveryday.gesture,
        params: { kind: "palmsUp" },
      });
    return { actor, helper };
  }
}

function prepareDoorway(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanScene.IWheelchairDoorway>,
): IAutoMovieMotionHumanPrepared {
  return prepareMobilityPlan(context, sceneMobility.wheelchairDoorway);
}

function prepareRimStroke(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHandrimStroke>,
): IAutoMovieMotionHumanPrepared {
  return prepareMobilityPlan(context, HumanHandrimStroke);
}

function prepareAidWalk(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanAidWalk>,
): IAutoMovieMotionHumanPrepared {
  return prepareMobilityPlan(context, HumanAidWalk);
}

function prepareHelperApproach(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanApproach.IParams>,
): IAutoMovieMotionHumanPrepared {
  return prepareMobilityPlan(context, approach);
}

/* Keep each mobility plan's clock, events and contacts in its prepared body. */
function prepareMobilityPlan<P extends object>(
  context: IAutoMovieMotionHumanActionContext<P>,
  action: IAutoMovieMotionHumanActionLaw<P>,
): IAutoMovieMotionHumanPrepared {
  const plan: IAutoMovieMotionHumanActionPlan = action.plan(context);
  const motion = planHumanAction(plan, context);
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "travel", length: motion.end, fixed: true, event: false }],
  });
  const yields = plan.yields ?? action.yields;
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases: { ...phases, events: () => [] },
    base: prepareHumanPlan(motion),
    parts: [],
    interrupts: action.interrupts,
    ...(yields === undefined ? {} : { yields }),
    ...(plan.contact === undefined ? {} : { decisive: plan.contact }),
  });
}

/*
 * The clearance a stroke of the chair keeps on each side of its wheels, when
 * the author gives none, metres (provisional staging margin).
 */
const MARGIN: number = 0.04;

function admitDoorway(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanScene.IWheelchairDoorway>,
  through: string,
  aperture: string | undefined,
  margin: number,
  stroke: IAutoMovieMotionHumanHandrimStroke,
): void {
  const pushing: readonly AutoMovieHumanSide[] =
    stroke.hand === undefined ? ["left", "right"] : [stroke.hand];
  for (const side of pushing)
    if (context.entry.holds[side] !== undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "hand",
        value: side,
        reason: `the ${side} hand holds ${context.entry.holds[side]}, so it cannot push its rim`,
        fix: "stroke with the free hand alone, or set the held prop down first",
      });
  const chair: IAutoMovieMotionHumanPropReader = context.prop(stroke.on);
  const left: IAutoMovieRigidTransform | undefined = chair.prepareSite?.(
    stroke.rims.left,
  )(context.offset);
  const right: IAutoMovieRigidTransform | undefined = chair.prepareSite?.(
    stroke.rims.right,
  )(context.offset);
  if (left === undefined || right === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "rims",
      value: stroke.on,
      reason: `${stroke.on} names no rim sites ${stroke.rims.left} and ${stroke.rims.right}`,
      fix: "stage a manual wheelchair with both handrim affordances",
    });
  const way: IHumanTravelDoorWayWay = prepareHumanTravelDoorWay(
    context.obstacles(),
    { through, ...(aperture === undefined ? {} : { aperture }) },
  )(context.entry.posture.root);
  const span: number = AutoMovieEngineVector3.distance(
    left.position,
    right.position,
  );
  const needed: number =
    span + 2 * (context.body.measure.forearmRadius + margin);
  if (way.opening.width < needed)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "aperture",
      value: way.opening.id,
      feasible: { kind: "range", minimum: needed, maximum: null, unit: "m" },
      reason: `the ${way.opening.width.toFixed(3)} m opening is narrower than the ${needed.toFixed(3)} m the chair's rims and pushing hands sweep`,
      fix: "widen or fully open the doorway, or route the chair through another opening",
    });
}

/*
 * An actor's chain and, with help, the helper's, which starts at film zero.
 */
interface IAssisted<Chain extends AutoMovieMotionHumanChainCore> {
  actor: Chain;
  helper?: AutoMovieMotionHumanChain;
}
