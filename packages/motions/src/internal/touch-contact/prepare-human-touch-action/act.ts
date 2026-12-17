import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieAffordance,
  IAutoMovieIntentTiming,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmCarry,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanRepeat,
  IAutoMovieMotionHumanTouch,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieMotionHumanTouchForm,
  IAutoMovieMotionHumanTouchSiteSite,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionTarget,
  IAutoMovieMotionTargetPerson,
  IAutoMovieMotionTargetProp,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBalance } from "../../../primitives/human/authoring/balance/AutoMovieMotionHumanBalance";
import { AutoMovieMotionHumanAuthoring } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBend } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanFrame } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanPhases } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRepeat } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanRepeat";
import { AutoMovieMotionHumanDominance } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { span as paceSpan } from "../../action-placement/span";
import { prepareOffset as humanHandPrepareOffset } from "../../hand-placement/human-hand/prepareOffset";
import { readHumanPropBinding } from "../../human-performance-reading/readHumanPropBinding";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { compileMotionFoundation } from "../../motion-compiler/composition/compileMotionFoundation";
import { prepareHumanOperand } from "../../motion-compiler/composition/prepareHumanOperand";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { canRepaceHumanReach } from "../../reach-placement/canRepaceHumanReach";
import { prepareHumanReachPartnerTrials } from "../../reach-placement/prepareHumanReachPartnerTrials";
import { HUMAN_REACH_WITHDRAWAL } from "../../reach/HUMAN_REACH_WITHDRAWAL";
import { reachArm } from "../../reach/reachArm";
import { IDENTITY } from "../../reference-frames/IDENTITY";
import { reportHumanVariations } from "../../seeded-variation/reportHumanVariations";
import { HUMAN_TOUCH_EFFECTORS } from "../HUMAN_TOUCH_EFFECTORS";
import { HUMAN_TOUCH_REACH_SHARE } from "../HUMAN_TOUCH_REACH_SHARE";
import { admitHumanTouchSite } from "../admitHumanTouchSite";
import { FORMS } from "./FORMS";
import type { ICarried } from "./ICarried";
import type { IForm } from "./IForm";
import type { TouchInstant } from "./TouchInstant";
import { drawn } from "./drawn";
import { gripped } from "./gripped";
import { leadingFingertip } from "./leadingFingertip";
import { palmRecess } from "./palmRecess";
import { prepareSitedFrame } from "./prepareSitedFrame";
import { presented } from "./presented";
import { restsOf } from "./restsOf";
import { retryTouchArm } from "./retryTouchArm";
import { touchLegAlternatives } from "./touchLegAlternatives";

/**
 * The touch's act: the phases, the entered base and the touching arms.
 * Parameter context: The action's context.
 * Parameter duration: Each repetition's length, seconds; paced by the
 * repetition owner when absent.
 * Returns: The act.
 */
export function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTouch.IParams>,
  duration: number | undefined,
  demand: "clock",
): IAutoMovieIntentTiming | IAutoMovieResult<IAutoMovieMotionHumanAuthoring.IPrepareResult, IAutoMovieMotionError, null>;
export function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTouch.IParams>,
  duration: number | undefined,
): IAutoMovieResult<IAutoMovieMotionHumanAuthoring.IPrepareResult, IAutoMovieMotionError, null>;
export function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTouch.IParams>,
  duration: number | undefined,
  demand?: "clock",
): IAutoMovieIntentTiming | IAutoMovieResult<IAutoMovieMotionHumanAuthoring.IPrepareResult, IAutoMovieMotionError, null> {
  const p: IAutoMovieMotionHumanTouch.IParams = context.params;
  if (
    p.tracking !== undefined &&
    (p.target.kind !== "prop" || p.other !== undefined || p.prop !== undefined)
  )
    return refuseHumanMotion({
      kind: "parameter",
      axis: "tracking",
      value: p.tracking,
      reason: "an observed touch follows a prop with one bare hand",
      fix: "name a prop target and one bare hand or omit tracking",
    }, context.offset);
  if (p.clear !== undefined && p.clear <= 0)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "clear",
      value: p.clear,
      reason: "a staged miss passes the region a positive distance off it",
      fix: "give clear in hand lengths above 0, or omit it for a touch that lands",
    }, context.offset);
  const kind: IAutoMovieMotionHumanTouchForm.Kind = p.kind ?? "pat";
  // The kind's stroke on the region, in hand lengths (the touch form table).
  const form: IForm = FORMS[kind];
  const still: boolean = form.still;
  const count: number = p.count ?? (kind === "stroke" || still ? 1 : 3);
  // The authored hold, or the performer's own when the author gives none.
  const dwell: IAutoMovieMotionHumanVariation.IQuantified | { value: number } =
    p.hold === undefined
      ? drawn(context, kind, "hold", still ? 1.2 : 0.4)
      : { value: p.hold };
  const hold: number = dwell.value;
  if (!Number.isInteger(count) || count < 1)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "count",
      value: count,
      reason: "a touch repeats its stroke a whole number of times",
      fix: "give a whole count of 1 or more",
    }, context.offset);
  if (hold < 0)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "hold",
      value: hold,
      reason: "a touch cannot dwell a negative time",
      fix: "give a hold of 0 s or more",
    }, context.offset);
  const placement: IAutoMovieMotionHumanTouchSiteSite | undefined =
    p.site === undefined ? undefined : admitHumanTouchSite(p.site);
  const targetReader: ReturnType<typeof prepareSitedFrame> = prepareSitedFrame(
    context,
    placement,
  );
  if (!targetReader.success) return targetReader;
  const prepareTarget: typeof targetReader.value = targetReader.value;
  const heldSide: AutoMovieHumanSide | undefined =
    p.prop === undefined
      ? undefined
      : context.entry.holds.left === p.prop && context.entry.holds.right !== p.prop
        ? "left"
        : "right";
  // A region on one of the performer's own arms is touched by the other hand:
  // no hand reaches its own forearm or back.
  const ownRegion: AutoMovieHumanoidRegion | undefined =
    p.target.kind === "self" ||
    (p.target.kind === "person" && p.target.subject === context.subject)
      ? p.target.region
      : undefined;
  const ownBone: AutoMovieHumanoidBone | undefined =
    ownRegion === undefined
      ? undefined
      : context.body.surfaces.regions[ownRegion].bone;
  const ownArm: AutoMovieHumanSide | undefined =
    ownBone === undefined || !/(UpperArm|LowerArm|Hand|Thumb|Index|Middle|Ring|Little)/.test(ownBone)
      ? undefined
      : ownBone.startsWith("left")
        ? "left"
        : ownBone.startsWith("right")
          ? "right"
          : undefined;
  const freeHand: AutoMovieHumanSide | undefined =
    ownArm === undefined ? undefined : ownArm === "left" ? "right" : "left";
  // A median region of one's own (the forehead, the belly, the nape) is
  // touched by the dominant hand, which performs a one-handed act that names
  // no hand.
  const median: AutoMovieHumanSide | undefined =
    ownRegion === undefined ||
    /(Left|Right)$/.test(ownRegion) ||
    /^(left|right)/.test(ownBone!)
      ? undefined
      : AutoMovieMotionHumanDominance.hand(context);
  if (freeHand !== undefined && (p.hand ?? heldSide) === ownArm)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "hand",
      value: ownArm,
      reason: `the ${ownArm} hand cannot touch the ${ownRegion} on its own arm`,
      fix: `touch it with the ${freeHand} hand, or omit hand`,
    }, context.offset);
  const named: AutoMovieHumanSide | undefined =
    p.hand ?? heldSide ?? freeHand ?? median;
  const primary: ReturnType<typeof prepareTarget> = prepareTarget(
    named ?? "right",
  );
  if (!primary.success) return withContactWarnings(primary, targetReader);
  const probeTarget: IAutoMovieMotionFrameTarget = primary.value;
  const used: IAutoMovieMotionHumanTouchEffector.IEffector =
    HUMAN_TOUCH_EFFECTORS[p.effector ?? "palm"];
  const partner: IAutoMovieMotionTargetPerson | undefined =
    p.target.kind === "person" && p.target.subject !== context.subject
      ? p.target
      : undefined;
  const partnerPath: IAutoMovieMotionTargetPerson | undefined =
    p.prop === undefined && p.other === undefined ? partner : undefined;
  const partnerContact: boolean = partnerPath !== undefined &&
    p.clear === undefined;
  const tips: Partial<Record<AutoMovieHumanSide, typeof used.surface>> = {};
  function surface(side: AutoMovieHumanSide): typeof used.surface {
    if (!partnerContact || p.effector !== "fingertips" || kind !== "squeeze")
      return used.surface;
    return (tips[side] ??= leadingFingertip(context.body, side));
  }
  const probe: IAutoMovieMotionHumanEffectorGoal = {
    effector: {
      type: "hand",
      side: "right",
      surface: surface(named ?? "right"),
    },
    target: probeTarget,
    ...(partnerContact ? { align: "contact" } : {}),
  };
  const alternate: ReturnType<typeof prepareTarget> | undefined =
    named === undefined && placement?.type === "reach"
      ? prepareTarget("left")
      : undefined;
  if (alternate?.success === false)
    return withContactWarnings(alternate, targetReader, primary);
  const leftTarget: IAutoMovieMotionFrameTarget | undefined = alternate?.value;
  // A close partner is an obstacle along the approach and withdrawal.
  // Start from the shoulder with more room to the contact site.
  const compare: boolean = partnerContact && named === undefined;
  const left: ReturnType<ReturnType<typeof AutoMovieMotionHumanReach.prepareMeasure>> | undefined =
    compare ? AutoMovieMotionHumanReach.prepareMeasure(context, {
      limb: "leftArm",
      side: "left",
      target: leftTarget ?? probeTarget,
      effector: { type: "hand", side: "left", surface: surface("left") },
    })(0) : undefined;
  const right: typeof left = compare ? AutoMovieMotionHumanReach.prepareMeasure(context, {
    limb: "rightArm",
    side: "right",
    target: probeTarget,
    effector: probe.effector,
  })(0) : undefined;
  const sites: readonly (Pick<IAutoMovieResult<unknown, IAutoMovieMotionError>, "warnings"> | undefined)[] =
    [targetReader, primary, alternate, left, right];
  if (left?.success === false || right?.success === false)
    return withContactWarnings({
      success: false,
      value: null,
      errors: [...(left?.success === false ? left.errors : []), ...(right?.success === false ? right.errors : [])],
    }, ...sites);
  const partnerReach: Readonly<Record<AutoMovieHumanSide, IAutoMovieMotionHumanReach.IMeasured>> | undefined =
    left !== undefined && right !== undefined
      ? { left: left.value, right: right.value }
      : undefined;
  const near: AutoMovieHumanSide | undefined =
    partnerReach === undefined ||
    partnerReach.left.slack === partnerReach.right.slack
      ? undefined
      : partnerReach.left.slack > partnerReach.right.slack
        ? "left"
        : "right";
  const namedSide: AutoMovieHumanSide | undefined = named ?? near;
  const picked: ReturnType<typeof AutoMovieMotionHumanReach.side> | undefined =
    namedSide === undefined
      ? AutoMovieMotionHumanReach.side(context, {
          goal: probe,
          ...(leftTarget === undefined ? {} : { leftTarget }),
        })
      : undefined;
  if (picked?.success === false)
    return withContactWarnings({ ...picked, value: null }, ...sites);
  const first: AutoMovieHumanSide = (namedSide ?? picked?.value)!;
  const target: IAutoMovieMotionFrameTarget =
    first === "left" ? (leftTarget ?? probeTarget) : probeTarget;

  // One hand's hold of an affordance with a grip takes it as a grip does.
  const contactProp: IAutoMovieMotionTargetProp | undefined =
    kind === "hold" &&
    p.target.kind === "prop" &&
    p.prop === undefined &&
    p.other === undefined &&
    p.clear === undefined &&
    p.site === undefined
      ? p.target
      : undefined;
  if (contactProp !== undefined) {
    const { subject, point: site }: IAutoMovieMotionTargetProp = contactProp;
    const bound: ReturnType<typeof readHumanPropBinding> = readHumanPropBinding(
      context,
      subject,
    );
    if (!bound.success) return withContactWarnings(bound, ...sites, picked);
    const grip: IAutoMovieAffordance["grip"] = bound.value.prop.affordances?.find(
      (affordance: IAutoMovieAffordance): boolean => affordance.id === site,
    )?.grip;
    if (grip !== undefined)
      return withContactWarnings(gripped(context, { type: "site", entity: subject, site }, first, hold), ...sites, picked);
  }

  const second: AutoMovieHumanSide = first === "right" ? "left" : "right";
  const partnerPalm: boolean = partnerContact &&
    (p.effector ??
    "palm") === "palm";
  const shoulderPalm: boolean =
    partnerPalm &&
    (partner?.region === "shoulderLeft" || partner?.region === "shoulderRight");
  const armPalm: boolean =
    partnerPalm &&
    (partner?.region === "upperArmLeft" || partner?.region === "upperArmRight");
  const restingPalm: boolean =
    (kind === "hold" || kind === "press") && (shoulderPalm || armPalm);
  const chestPress: boolean = partnerPalm && kind === "press" &&
    (partner?.region === "chestLeft" || partner?.region === "chestRight");
  const crownGrip: boolean = partnerContact && kind === "squeeze" &&
    p.effector === "fingertips" && partner?.region === "crown";
  const pointing: boolean = partnerContact && p.effector === "forefinger";
  const backhand: boolean = partner !== undefined && p.prop === undefined &&
    p.other === undefined && p.effector === "handBack" &&
    (p.tangent === "across" || p.clear !== undefined);
  const armSqueeze: boolean = armPalm && kind === "squeeze";
  const normalApproach: boolean = restingPalm ||
    chestPress ||
    crownGrip ||
    armSqueeze;
  const liftedPalm: boolean = shoulderPalm && form.lift > 0;
  const clearance: number = AutoMovieMotionHumanFrame.distance(
    context,
    "hand",
    p.clear ?? 0,
  );
  const goalOf = (
    side: AutoMovieHumanSide,
    on: IAutoMovieMotionFrameTarget,
  ): IAutoMovieMotionHumanEffectorGoal => {
    const effector: IAutoMovieMotionHumanEffector =
      p.prop !== undefined && side === first
        ? {
            type: "held",
            prop: p.prop,
            ...(p.point === undefined ? {} : { site: p.point }),
          }
        : { type: "hand", side, surface: surface(side) };
    const goal: IAutoMovieMotionHumanEffectorGoal = {
      effector,
      target: on,
      align: "contact",
      margin: {
        type: "share",
        share: p.arms === "straight" ? 1 : HUMAN_TOUCH_REACH_SHARE,
      },
    };
    // Keep the partner's surface normal, but orient the fingers from
    // the reaching body. Following a facing partner's tangent can put
    // the wrist across the shoulder or the palm through the upper arm.
    if (restingPalm || liftedPalm || armSqueeze) {
      goal.target = {
        type: "aimed",
        at: on,
        toward: {
          type: "offset",
          of: on,
          transform: { position: { x: 0, y: 1, z: 0 }, rotation: IDENTITY },
        },
        roll: { type: "root" },
      };
    }
    if (restingPalm || chestPress || armSqueeze) {
      // A resting palm can spin in the local tangent plane. Keep the
      // material point and opposing normal while fitting the fingers clear.
      goal.freedom = {
        type: "slab",
        normal: AutoMovieCoreVector3.normalize(
          humanHandPrepareOffset(context.body, side, "palm", "flat")().normal,
        ),
      };
    }
    // A bare back-of-hand strike on a facing partner's lateral region follows
    // the performer's forward direction so the wrist stays on the performer's
    // side of the cheek instead of pulling the forearm through the head.
    if (backhand) {
      goal.target = {
        type: "aimed",
        at: on,
        toward: {
          type: "offset",
          of: on,
          transform: { position: { x: 0, y: 1, z: 0 }, rotation: IDENTITY },
        },
        roll: {
          type: "offset",
          of: { type: "root" },
          transform: {
            position: { x: 0, y: 0, z: 0 },
            rotation: {
              x: -Math.SQRT1_2,
              y: 0,
              z: 0,
              w: Math.SQRT1_2,
            },
          },
        },
      };
      goal.freedom = {
        type: "cone",
        axis: AutoMovieCoreVector3.normalize(
          humanHandPrepareOffset(context.body, side, "handBack", "relaxed")()
            .normal,
        ),
        from: 0,
        to: 45,
      };
    } else if (pointing || crownGrip) {
      // A tip's +Z is the palm normal. The palm faces down for a poke,
      // back toward the performer as the fingers curl over the crown.
      // Keep +Y on the receiving surface for the stroke and withdrawal.
      goal.target = {
        type: "aimed",
        at: on,
        toward: {
          type: "offset",
          of: on,
          transform: { position: { x: 0, y: 1, z: 0 }, rotation: IDENTITY },
        },
        roll: {
          type: "offset",
          of: { type: "root" },
          transform: {
            position: { x: 0, y: 0, z: 0 },
            rotation: partner?.region === "crown" ? { x: 0, y: 1, z: 0, w: 0 } : {
              x: Math.SQRT1_2,
              y: 0,
              z: 0,
              w: Math.SQRT1_2,
            },
          },
        },
      };
      if (pointing) goal.freedom = {
        type: "cone",
        axis: AutoMovieCoreVector3.normalize(
          humanHandPrepareOffset(context.body, side, "indexTip", "point")()
            .normal,
        ),
        from: 0,
        to: 65,
      };
    }
    // The approach, stroke and retreat share the displayed surface clock.
    // A delayed setback against current colliders jumps at first contact.
    if (p.tracking === "observed" || partnerContact ||
        (partner !== undefined && p.clear !== undefined)) {
      goal.track = "live";
      goal.delay = 0;
    }
    const site: IAutoMovieMotionTarget | undefined = side === first
      ? p.target
      : p.other;
    const offset: number =
      still && p.clear === undefined && effector.type === "hand" &&
      (p.effector ?? "palm") === "palm" &&
      (site?.kind === "self" || (site?.kind === "person" && site.subject === context.subject))
        ? -palmRecess(context.body, side)
        : clearance;
    if (offset !== 0)
      goal.offset = {
        position: { x: 0, y: offset, z: 0 },
        rotation: IDENTITY,
      };
    return goal;
  };
  const firstGoal: IAutoMovieMotionHumanEffectorGoal = goalOf(first, target);
  const other: IAutoMovieMotionTarget | undefined = p.other;
  const otherGoal: IAutoMovieMotionHumanEffectorGoal | undefined =
    other === undefined
      ? undefined
      : goalOf(second, AutoMovieMotionHumanFrame.relativePoint(context, other));
  const siteOf = (
    goal: IAutoMovieMotionHumanEffectorGoal,
  ): IAutoMovieMotionFrameTarget =>
    goal.offset === undefined
      ? goal.target
      : { type: "offset", of: goal.target, transform: goal.offset };

  // The performer's own lift and slide of the kind's stroke.
  const lifted: IAutoMovieMotionHumanVariation.IQuantified | null =
    form.lift === 0
      ? null
      : drawn(
          context,
          kind,
          "lift",
          AutoMovieMotionHumanFrame.distance(context, "hand", form.lift),
        );
  const slid: IAutoMovieMotionHumanVariation.IQuantified | null =
    form.travel === 0
      ? null
      : drawn(
          context,
          kind,
          "travel",
          AutoMovieMotionHumanFrame.distance(context, "hand", form.travel),
        );
  const lift: number = lifted?.value ?? 0;
  const slide: number = slid?.value ?? 0;
  const strokeOf = (
    goal: IAutoMovieMotionHumanEffectorGoal,
    liftedGoal?: (height: number) => IAutoMovieMotionHumanEffectorGoal,
  ): IAutoMovieMotionHumanRepeat.IStroke | null => {
    if (form.still) return null;
    const { offset: _offset, ...base }: IAutoMovieMotionHumanEffectorGoal = goal;
    // On a pointing retry the offset turns only the wrist. Apply it after
    // the stroke and its raised waypoint, both in the receiving frame.
    const at: IAutoMovieMotionFrameTarget = pointing
      ? goal.target
      : siteOf(goal);
    const moving: IAutoMovieMotionHumanEffectorGoal = pointing ? goal : base;
    const position: IAutoMovieVector3 = {
      x: p.tangent === "across" ? slide : 0,
      y: lift,
      z: p.tangent === "across" ? 0 : slide,
    };
    return {
      type: "between",
      from: { ...moving, target: at },
      to: {
        ...(liftedGoal?.(lift) ?? moving),
        target: {
          type: "offset",
          of: at,
          transform: { position, rotation: IDENTITY },
        },
      },
    };
  };
  const stroke: IAutoMovieMotionHumanRepeat.IStroke | null = strokeOf(
    firstGoal,
  );

  // The approach and the return over the first hand's travel.
  const measuredTravel: ReturnType<ReturnType<typeof AutoMovieMotionHumanReach.prepareMeasureFrame>> | undefined =
    partnerReach === undefined ? AutoMovieMotionHumanReach.prepareMeasureFrame(context, {
      limb: `${first}Arm`,
      side: first,
      target: siteOf(firstGoal),
      effector: firstGoal.effector,
    })(0) : undefined;
  if (measuredTravel?.success === false)
    return withContactWarnings(measuredTravel, ...sites, picked);
  const travel: number = (measuredTravel?.value.measured ??
    partnerReach![first]).travel;
  const initialFrame: IAutoMovieRigidTransform | undefined = measuredTravel?.value.frame;
  const measured: IAutoMovieResult<number, IAutoMovieMotionError, null> =
    stroke === null
      ? { success: true, value: 0 }
      : AutoMovieMotionHumanRepeat.length(context, {
          stroke,
          count,
          ...(duration === undefined ? {} : { cycleSeconds: duration }),
        });
  if (!measured.success)
    return withContactWarnings(measured, ...sites, picked, measuredTravel);
  // Enter and leave a stationary bearing along the receiving normal.
  // A lateral stroke uses the same half-hand clearance on its outer leg.
  const lateralPartner: boolean =
    liftedPalm || normalApproach || pointing || backhand ||
    (partnerContact && p.tangent === "across");
  const approachHeight: number = lateralPartner
    ? Math.max(lift, context.body.measure.hand / 2)
    : lift;
  // A stationary palm has no stroke to carry it clear. Reach inserts
  // the two normal legs around the dwell. On each journey the free
  // transport is at most travel + height, followed or preceded by the
  // height of the normal leg itself.
  const journey: number =
    travel + (normalApproach ? 2 * approachHeight : approachHeight);
  function raisedAt(
    height: number,
    path: IAutoMovieMotionHumanRepeat.IStroke | null,
  ): IAutoMovieMotionHumanEffectorGoal | undefined {
    if (!(partnerContact || backhand) || lift <= 0 || path?.type !== "between")
      return undefined;
    if (!lateralPartner) return path.to;
    return {
      ...path.to,
      target: {
        type: "offset",
        of: path.from.target,
        transform: { position: { x: 0, y: height, z: 0 }, rotation: IDENTITY },
      },
    };
  }
  const raised: IAutoMovieMotionHumanEffectorGoal | undefined = raisedAt(
    approachHeight,
    stroke,
  );
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"approach" | "lower" | "strokeStart" | "strokeEnd" | "relax", "ready">> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        {
          name: "approach",
          // The raised hand must line up with the contact before descent.
          length: lateralPartner
            ? { type: "aimed", reach: journey, target: 0 }
            : { type: "transport", reach: travel },
          event: false,
        },
        ...(raised === undefined ? [] : [{
          name: "lower" as const,
          length: lateralPartner
            ? { type: "aimed" as const, reach: approachHeight, target: 0 }
            : { type: "transport" as const, reach: approachHeight },
          event: false,
        }]),
        { name: "strokeStart", length: measured.value, fixed: true },
        { name: "strokeEnd", length: hold, still: true },
        {
          name: "relax",
          length: lateralPartner
            ? { type: "aimed", reach: journey, target: 0 }
            : { type: "transport", reach: travel },
        },
      ],
      names: { strokeStart: "ready" },
      ...(p.manner === undefined ? {} : { manner: p.manner }),
    });
  if (!clock.success)
    return withContactWarnings(clock, ...sites, picked, measuredTravel, measured);
  const phases: IAutoMovieMotionHumanPhases<TouchInstant> = clock.value;

  if (demand === "clock")
    return { duration: phases.end, events: phases.events() };

  // A grounded body reaches a region off itself by rising, leaning, turning
  // and stepping; a seated or carried body by leaning alone.
  const grounded: boolean =
    context.carrier === undefined &&
    context.entry.feet.left.planted &&
    context.entry.feet.right.planted;
  const recourse: readonly IAutoMovieMotionHumanDefault.Recourse[] =
    grounded && p.target.kind !== "self"
      ? ["rise", "lean", "turn", "step"]
      : ["lean"];
  // The declared rests of each arm, its side exchanged when the left hand
  // leads.
  const carried: ICarried = restsOf(p.rests, first);
  const exact: boolean =
    p.clear === undefined && target.type === "surfacePatch";
  const armOf = (
    side: AutoMovieHumanSide,
    goal: IAutoMovieMotionHumanEffectorGoal,
    approach: number = approachHeight,
    retreat: number = approachHeight,
    liftedGoal?: (height: number) => IAutoMovieMotionHumanEffectorGoal,
  ): IAutoMovieMotionHumanReach.IArm<TouchInstant> => {
    const own: IAutoMovieMotionHumanRepeat.IStroke | null =
      goal === firstGoal ? stroke : strokeOf(goal, liftedGoal);
    const waypoint: IAutoMovieMotionHumanEffectorGoal | undefined =
      approach === approachHeight && own === stroke
        ? raised
        : raisedAt(approach, own);
    const site: IAutoMovieMotionTarget | undefined = side === first
      ? p.target
      : p.other;
    // A palm resting on the performer needs both fitted contact keys.
    // Replaying the nominal wrist after projection can lift it off the body.
    const ownPalm: boolean =
      p.clear === undefined && goal.effector.type === "hand" &&
      goal.effector.surface === "palm" &&
      (site?.kind === "self" ||
        (site?.kind === "person" &&
        site.subject === context.subject));
    const folded: boolean =
      goal.effector.type === "hand" && p.effector === "fingertips" && still &&
      (site?.kind === "self" ||
        (site?.kind === "person" &&
        site.subject === context.subject)) &&
      (site.region === "shoulderLeft" || site.region === "shoulderRight");
    const arm: IAutoMovieMotionHumanReach.IArm<TouchInstant> = {
      phases,
      side,
      stages:
        own === null
          ? [
              {
                type: "goal",
                goal: normalApproach
                  ? { ...goal, setback: approach, retreat }
                  : goal,
                start: "strokeStart",
                end: "relax",
                ...((side === first && exact) || ownPalm || normalApproach ? { touch: true as const } : {}),
              },
            ]
          : [
              ...(waypoint === undefined ? [] : [{
                type: "goal" as const,
                goal: { ...(liftedGoal?.(approach) ?? waypoint), target: waypoint.target, delay: 0 },
                start: "lower" as const,
              }]),
              {
                type: "stroke",
                stroke: own,
                effector: goal.effector,
                count,
                start: "strokeStart",
                end: "strokeEnd",
              },
              // The hand already observes the site when the strokes end.
              // Keeping that clock through the dwell preserves the join.
              ...(hold > 0
                ? [{
                    type: "goal" as const,
                    goal: {
                      ...goal,
                      delay: 0,
                      // Lift from the surface before returning a lateral/shoulder touch to rest.
                      ...(lateralPartner && lift > 0 ? { retreat } : {}),
                    },
                    start: "relax" as const,
                    ...(liftedGoal === undefined ? {} : { [HUMAN_REACH_WITHDRAWAL]: liftedGoal(retreat) }),
                    ...(partnerContact ? { touch: true as const } : {}),
                  }]
                : []),
            ],
      back: "end",
      recourse,
      upright: "end",
      // A miss grants no resting surface, even on the named region.
      ...(partnerContact
        ? { keep: { subjects: [], onPartner: partnerPath } }
        : partnerPath !== undefined
          ? { keep: { subjects: [{ type: "performer", subject: partnerPath.subject }] } }
          : {}),
      elbow: p.elbow === "level"
        ? { type: "level" }
        : p.elbow === "natural"
          ? { type: "strain" }
          : crownGrip
            ? { type: "preset", preset: "raised" }
            : folded || pointing
              ? { type: "preset", preset: "forward" }
              : { type: "strain" },
    };
    if (p.prop === undefined || side !== first)
      arm.shape =
        partnerContact && p.effector === "forefinger"
          ? "point"
          : folded
            ? "relaxed"
            : used.shape;
    const rests: IAutoMovieMotionHumanArmCarry.ICarryRest[] =
      side === first ? carried.first : carried.other;
    if (rests.length !== 0) arm.rests = rests;
    return arm;
  };
  // A region of one's own lower arm or the back of its hand is presented to
  // the touching hand palm down, which turns those regions up, unless that
  // arm reaches a goal of its own.
  const presenting: IAutoMovieMotionHumanAuthoring.IPartOutcome | undefined =
    ownArm === undefined ||
    otherGoal !== undefined ||
    (ownBone !== `${ownArm}LowerArm` &&
      ownRegion !== `handBack${ownArm === "left" ? "Left" : "Right"}`)
      ? undefined
      : prepareHumanOperand(context, phases, "reachArm", {
          type: "reachArm",
          props: {
            side: ownArm,
            stages: [
              {
                type: "goal",
                goal: presented(context, ownArm),
                start: "strokeStart",
                end: "relax",
              },
            ],
            back: "end",
            recourse: [],
          },
        }, 0);
  // A refused presentation leaves no arm to reach over it.
  const presentation: IAutoMovieMotionHumanPreparedPart | null | undefined =
    presenting === undefined || !("success" in presenting)
      ? presenting
      : presenting.success
        ? presenting.value
        : null;
  const selfHold: boolean =
    exact && still && p.effector === "fingertips" &&
    (p.target.kind === "self" ||
      (p.target.kind === "person" &&
      p.target.subject === context.subject));
  const traceArm: boolean =
    selfHold && otherGoal === undefined && firstGoal.effector.type === "hand";
  const reach: IAutoMovieMotionHumanAuthoring.IPartOutcome | undefined =
    presentation === null
      ? undefined
      : otherGoal === undefined
        ? oneArm(presentation)
        : prepareHumanOperand(context, phases, "reachBoth", {
            type: "reachBoth",
            props: {
              left: armOf("left", first === "left" ? firstGoal : otherGoal),
              right: armOf("right", first === "right" ? firstGoal : otherGoal),
            },
          }, 0);
  const reached: boolean = reach !== undefined &&
    (!("success" in
    reach) ||
    reach.success);
  function oneArm(
    presentation: IAutoMovieMotionHumanPreparedPart | undefined,
  ): ReturnType<typeof AutoMovieMotionHumanReach.both> {
    const base: IAutoMovieMotionHumanActionContext = presentation === undefined
      ? context
      : AutoMovieMotionHumanAuthoring.over(context, [presentation]);
    type Plan = ReturnType<typeof AutoMovieMotionHumanReach.arm>;
    const bindPartner: ReturnType<typeof prepareHumanReachPartnerTrials> | undefined =
      partnerContact && partnerPath !== undefined && (pointing || backhand || normalApproach)
        ? prepareHumanReachPartnerTrials(base, partnerPath)
        : undefined;
    function plan(
      request: IAutoMovieMotionHumanReach.IArm<TouchInstant>,
    ): Plan {
      return reachArm(base, request, bindPartner);
    }
    const nominal: IAutoMovieMotionHumanReach.IArm<TouchInstant> = armOf(
      first,
      firstGoal,
    );
    const arm: Plan = plan(nominal);
    if (
      !arm.success &&
      partnerContact &&
      (pointing ||
      backhand ||
      normalApproach)
    ) {
      const failures: IAutoMovieMotionError[] = [];
      // A pace refusal belongs to one arm group. Return it before another
      // solve overwrites the group's handover or diagnostics copy the error.
      function needsTime(failed: Extract<Plan, { success: false }>): boolean {
        if (failed.errors.length !== 1) return false;
        const timing: ReturnType<typeof paceSpan> = paceSpan(failed.errors[0]);
        return timing !== undefined && timing.needs > timing.had;
      }
      // A direct caller has no pacing pass. It can still take a shorter
      // path on this clock, keeping the original refusal if none fits.
      let timingFailure: Plan | undefined = needsTime(arm) ? arm : undefined;
      const canRepace: boolean = canRepaceHumanReach(base.handover);
      if (timingFailure !== undefined && canRepace) return timingFailure;
      function retry(trial: string, request: typeof nominal): Plan | undefined {
        const result: Plan = plan(request);
        if (result.success) return result;
        if (needsTime(result)) {
          if (canRepace) return result;
          timingFailure ??= result;
          return undefined;
        }
        for (const error of result.errors)
          failures.push({ ...error, reason: `${trial}: ${error.reason}` });
        return undefined;
      }
      // A free palm can swivel the fingers into the neck before the stroke.
      // Constrain the spin to zero while keeping the opposing normal.
      if (still && firstGoal.freedom?.type === "slab") {
        const aligned: Plan | undefined = retry(
          "fixed palm",
          armOf(first, {
            ...firstGoal,
            freedom: { type: "fixed" },
          }),
        );
        if (aligned !== undefined) return aligned;
      }
      // Keep both motion clocks and the contact fixed. A tap can withdraw
      // through its own lift when the half-hand path crosses the torso.
      const elbow: IAutoMovieMotionHumanReach.IElbow | undefined =
        p.elbow !== undefined
          ? undefined
          : backhand
            ? { type: "preset", preset: "raised" }
            : { type: "level" };
      const legs: ReturnType<typeof touchLegAlternatives> = touchLegAlternatives(
        approachHeight,
        lift,
        stroke === null
          ? normalApproach
          : raised !== undefined && lateralPartner,
        stroke === null ? normalApproach : hold > 0 && lateralPartner,
      );
      // Reuse the existing aimed-frame observation. A separate measurement
      // could advance a live partner reader or duplicate its warnings.
      const pole: IAutoMovieVector3 | undefined =
        pointing && initialFrame !== undefined && nominal.elbow?.type === "preset"
          ? AutoMovieCoreQuaternion.rotateVector(
              AutoMovieCoreQuaternion.inverse(initialFrame.rotation),
              AutoMovieCoreVector3.subtract(
                AutoMovieMotionHumanBend.prepareArm(context.body, first, nominal.elbow.preset)(
                  context.entry.posture,
                ),
                initialFrame.position,
              ),
            )
          : undefined;
      const knuckle: IAutoMovieVector3 | undefined = pointing
        ? context.body.rest[AutoMovieCoreBoneIndex[`${first}IndexProximal`]]
        : undefined;
      const distal: IAutoMovieVector3 | undefined = pointing
        ? context.body.rest[AutoMovieCoreBoneIndex[`${first}IndexDistal`]]
        : undefined;
      const alternative: Plan | undefined = retryTouchArm(
        nominal,
        firstGoal,
        pointing,
        legs,
        elbow,
        armOf,
        retry,
        pole,
        knuckle && distal
          ? {
              lead: AutoMovieCoreVector3.distance(knuckle, distal),
              breadth: context.body.measure.handBreadth,
            }
          : undefined,
      );
      if (alternative !== undefined) return alternative;
      if (timingFailure !== undefined) return timingFailure;
      if (failures.length > 0) {
        const times: string = (["lower", "strokeStart", "strokeEnd", "relax", "end"] as const)
          .filter((key) => key !== "lower" || raised !== undefined)
          .map((key) => `${key} ${phases.time(key).toFixed(3)} s`)
          .join(", ");
        return {
          ...arm,
          errors: [
            ...arm.errors.map((error) => ({ ...error, reason: `${error.reason} (${times})` })),
            ...failures,
          ],
        };
      }
    }
    if (!arm.success || !traceArm) return arm;
    return withContactWarnings(
      AutoMovieMotionHumanReach.trajectory(context, {
        part: arm.value,
        side: first,
        span: {
          start: phases.time("start"),
          ready: phases.time("strokeStart"),
          relax: phases.time("relax"),
          end: phases.time("end"),
        },
      }),
      arm,
    );
  }
  const parts: IAutoMovieMotionHumanAuthoring.IPrepareResult["parts"][number][] = [
    ...(presenting === undefined ? [] : [presenting]),
    ...(reach === undefined ? [] : [reach]),
    reportHumanVariations(
      [dwell, lifted, slid]
        .filter((q): q is IAutoMovieMotionHumanVariation.IQuantified => q !== null && "use" in q)
        .map((
          q: IAutoMovieMotionHumanVariation.IQuantified,
        ): IAutoMovieMotionHumanVariation.IUse => q.use),
    ),
  ];
  // A held tip is the moving effector. The entered grip follows its
  // authoring hand throughout the stroke and survives the return.
  if (p.prop !== undefined && reached)
    parts.push(prepareHumanOperand(context, phases, "custodyCarry", {
      type: "custodyCarry",
      props: { prop: p.prop, sides: [first], start: "start", end: "end" },
    }, 0));
  const balance: typeof p.balance = p.balance;
  const kept: ReturnType<typeof AutoMovieMotionHumanBalance.keep> | undefined =
    reached && balance !== undefined
      ? AutoMovieMotionHumanBalance.keep(context, {
          phases,
          ...(balance.by === undefined ? {} : { by: balance.by }),
          start: "start",
          end: "end",
        })
      : undefined;
  if (kept !== undefined) parts.push(kept);
  if (
    reached &&
    kept?.success !== false &&
    p.tracking === "observed" &&
    context.settled === true
  )
    parts.push(
      AutoMovieMotionHumanFrame.verifyHandContact(context, {
        side: first,
        surface: surface(first),
        goal: firstGoal,
        time: phases.time("strokeEnd"),
        instant: "strokeEnd",
        tolerance: 0.01,
        name: "touch.observedContact",
        act: "touch",
        axis: "region",
        fix: "bring the moving prop within reach, give the stroke more time, or cut before contact",
      }),
    );
  return withContactWarnings({
    success: true,
    value: {
      phases,
      // A hand holding a prop stays with its hold unless the touch moves it.
      base: compileMotionFoundation("entered")(context, phases),
      decisive: "strokeStart",
      parts,
    },
  }, ...sites, picked, measuredTravel, measured, clock);
}
