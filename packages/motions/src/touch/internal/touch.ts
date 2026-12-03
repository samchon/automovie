import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionName,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionFrameTargetSurfacePatch,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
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
  IAutoMovieMotionHumanTouchContacts,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieMotionHumanTouchEffectors,
  IAutoMovieMotionHumanTouchForm,
  IAutoMovieMotionHumanTouchSiteSite,
  IAutoMovieMotionTarget,
  IAutoMovieMotionTargetProp,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBalance } from "../../authoring/AutoMovieMotionHumanBalance";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRepeat } from "../../authoring/AutoMovieMotionHumanRepeat";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareObservedTouchVerification } from "./prepareObservedTouchVerification";
import { touchEffectors } from "./touchEffectors";
import { touchSite } from "./touchSite";

/*
 * One or both hands touch a partner's or the performer's own region with a tap,
 * pat, stroke, rub, press, squeeze, hold or scratch (Jung et al. 2017). Social
 * touches and self-directed touches are rows of this one law, each stating
 * effector, region, kind and timing.
 *
 * The act is data over the authoring owners. The hand reaches its region in the
 * free-space transport time of its travel (`AutoMovieMotionHumanReach.measure`,
 * `transport` phase), repeats the kind's stroke `count` times
 * (`AutoMovieMotionHumanRepeat`: a lift off the region along its normal for a
 * tap or a pat, a slide along the region for a stroke, a rub or a scratch),
 * holds, and returns over the same transport (`AutoMovieMotionHumanReach.arm`,
 * or `both` for two hands). A region beyond the arm recruits the body by the
 * reach's recourse ladder: a grounded body rises, leans, turns and takes one
 * step toward a region off its own body; a seated or carried body only leans.
 * One hand's hold of a prop affordance that declares a grip takes it as a grip
 * does, without carrying the prop (`AutoMovieMotionHumanGrip.on`).
 *
 * Events: `ready` on the region (`strokeStart`), `strokeEnd` after the
 * repetitions, `relax` leaving. A touch may be cut before it arrives or from
 * `relax` on, into standing, a walk, a gesture or another touch, the declined
 * handshake's rule.
 */
export namespace touch {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionName = "touch";

  /*
   * Cancel table.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
    AutoMovieMotionHumanCut.table({
      rows: [
        { target: "stand", window: "fromRelax", blend: "smooth" },
        { target: "gesture", window: "fromRelax", blend: "smooth" },
        { target: "touch", window: "fromRelax", blend: "smooth" },
        { target: "walk", window: "fromRelax", blend: "smooth" },
        { target: "flinch", window: "anytime", blend: "reflex" },
      ],
    });

  /*
   * A touch may be performed over a carrier: it claims the touching arms and
   * hands, and the trunk when it must lean.
   */
  export const overlay: boolean = true;

  /*
   * Each part's effector (`touchEffectors`).
   */
  export const EFFECTORS: Readonly<
    Record<
      IAutoMovieMotionHumanTouchEffectors.With,
      IAutoMovieMotionHumanTouchEffector.IEffector
    >
  > = touchEffectors.TABLE;

  /*
   * The share of the arm's length (upper arm and forearm) the wrist is kept
   * within before the body is recruited, so the elbow never locks straight on
   * a region (provisional, the operated part's share).
   */
  export const REACH: number = 0.97;

  /*
   * A light, sudden flick of the hand's surface, seconds a stroke: no study of
   * a hair flick or a brushing flick was found, so the duration of a natural
   * flick gesture stands in as a proxy, 0.151 s (151 +- 53 ms, Moyle and
   * Cockburn 2003, "A Flick in the Right Direction", AUIC 2003, CRPIT 18; 29
   * participants, 5200 flicks measured at a pointing device).
   */
  export const FLICK: number = 0.151;

  /*
   * Prepare the contact phrase and its arm parts.
   * When the count is not a positive whole number, the hold is negative, the
   * clearance is not positive, the region is out of reach, `prop` names a prop
   * the hand does not hold or a point it lacks, or observed tracking is asked
   * of anything but one bare hand on a prop.
   */
  export function prepareAct(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTouch.IParams>,
    duration?: number,
  ): IAutoMovieMotionHumanAuthoring.IPrepare {
    return { ...act(context, duration), interrupts, overlay };
  }
}

/*
 * The touch's act: the phases, the entered base and the touching arms.
 * Parameter context: The action's context.
 * Parameter duration: Each repetition's length, seconds; paced by the
 * repetition owner when absent.
 * Returns: The act.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTouch.IParams>,
  duration: number | undefined,
): IAutoMovieMotionHumanAuthoring.IPrepare {
  const p: IAutoMovieMotionHumanTouch.IParams = context.params;
  if (
    p.tracking !== undefined &&
    (p.target.kind !== "prop" || p.other !== undefined || p.prop !== undefined)
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "tracking",
      value: p.tracking,
      reason: "an observed touch follows a prop with one bare hand",
      fix: "name a prop target and one bare hand or omit tracking",
    });
  if (p.clear !== undefined && !(p.clear > 0))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "clear",
      value: p.clear,
      reason: "a staged miss passes the region a positive distance off it",
      fix: "give clear in hand lengths above 0, or omit it for a touch that lands",
    });
  const kind: IAutoMovieMotionHumanTouchForm.Kind = p.kind ?? "pat";
  // The kind's stroke on the region, in hand lengths (the touch form table).
  const form: IForm = FORMS[kind];
  const still: boolean = form.still;
  const count: number = p.count ?? (kind === "stroke" || still ? 1 : 3);
  const hold: number = p.hold ?? (still ? 1.2 : 0.4);
  if (!Number.isInteger(count) || count < 1)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "count",
      value: count,
      reason: "a touch repeats its stroke a whole number of times",
      fix: "give a whole count of 1 or more",
    });
  if (hold < 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "hold",
      value: hold,
      reason: "a touch cannot dwell a negative time",
      fix: "give a hold of 0 s or more",
    });
  const placement: IAutoMovieMotionHumanTouchSiteSite | undefined =
    p.site === undefined ? undefined : touchSite.admit(p.site);
  const prepareTarget: ReturnType<typeof prepareSitedFrame> =
    prepareSitedFrame(context, placement);
  const heldSide: AutoMovieHumanSide | undefined =
    p.prop === undefined
      ? undefined
      : context.entry.holds.left === p.prop && context.entry.holds.right !== p.prop
        ? "left"
        : "right";
  const named: AutoMovieHumanSide | undefined = p.hand ?? heldSide;
  const probeTarget: IAutoMovieMotionFrameTarget = prepareTarget(named ?? "right");
  const used: IAutoMovieMotionHumanTouchEffector.IEffector =
    touch.EFFECTORS[p.effector ?? "palm"];
  const probe: IAutoMovieMotionHumanEffectorGoal = {
    effector: { type: "hand", side: "right", surface: used.surface },
    target: probeTarget,
  };
  const leftTarget: IAutoMovieMotionFrameTarget | undefined =
    named === undefined && placement?.type === "reach"
      ? prepareTarget("left")
      : undefined;
  const first: AutoMovieHumanSide =
    named ??
    AutoMovieMotionHumanReach.side(context, {
      goal: probe,
      ...(leftTarget === undefined ? {} : { leftTarget }),
    });
  const target: IAutoMovieMotionFrameTarget =
    first === "left" ? (leftTarget ?? probeTarget) : probeTarget;

  // One hand's hold of an affordance with a grip takes it as a grip does.
  if (
    kind === "hold" &&
    p.target.kind === "prop" &&
    p.prop === undefined &&
    p.other === undefined &&
    p.clear === undefined &&
    p.site === undefined &&
    context
      .prop(p.target.subject)
      .prop.affordances?.find((a) => a.id === (p.target as IAutoMovieMotionTargetProp).point)
      ?.grip !== undefined
  )
    return gripped(
      context,
      { type: "site", entity: p.target.subject, site: p.target.point },
      first,
      hold,
    );

  const second: AutoMovieHumanSide = first === "right" ? "left" : "right";
  const hand: number = context.body.measure.hand;
  const clearance: number = (p.clear ?? 0) * hand;
  const goalOf = (
    side: AutoMovieHumanSide,
    on: IAutoMovieMotionFrameTarget,
  ): IAutoMovieMotionHumanEffectorGoal => {
    const effector: IAutoMovieMotionHumanEffector =
      p.prop !== undefined && side === first
        ? { type: "held", prop: p.prop, ...(p.point === undefined ? {} : { site: p.point }) }
        : { type: "hand", side, surface: used.surface };
    const goal: IAutoMovieMotionHumanEffectorGoal = {
      effector,
      target: on,
      align: "contact",
      margin: { type: "share", share: p.arms === "straight" ? 1 : touch.REACH },
    };
    if (p.tracking === "observed") {
      goal.track = "live";
      goal.delay = 0;
    }
    if (clearance > 0)
      goal.offset = {
        position: { x: 0, y: clearance, z: 0 },
        rotation: IDENTITY,
      };
    return goal;
  };
  const firstGoal: IAutoMovieMotionHumanEffectorGoal = goalOf(first, target);
  const otherGoal: IAutoMovieMotionHumanEffectorGoal | undefined =
    p.other === undefined
      ? undefined
      : goalOf(second, frameOf(context, p.other));
  const siteOf = (
    goal: IAutoMovieMotionHumanEffectorGoal,
  ): IAutoMovieMotionFrameTarget =>
    goal.offset === undefined
      ? goal.target
      : { type: "offset", of: goal.target, transform: goal.offset };

  const strokeOf = (
    goal: IAutoMovieMotionHumanEffectorGoal,
  ): IAutoMovieMotionHumanRepeat.IStroke | null => {
    if (form.still) return null;
    const { offset: _offset, ...base } = goal;
    const at: IAutoMovieMotionFrameTarget = siteOf(goal);
    const travel: number = form.travel * hand;
    const position: IAutoMovieVector3 = {
      x: p.tangent === "across" ? travel : 0,
      y: form.lift * hand,
      z: p.tangent === "across" ? 0 : travel,
    };
    return {
      type: "between",
      from: { ...base, target: at },
      to: {
        ...base,
        target: {
          type: "offset",
          of: at,
          transform: { position, rotation: IDENTITY },
        },
      },
    };
  };
  const stroke: IAutoMovieMotionHumanRepeat.IStroke | null = strokeOf(firstGoal);

  // The approach and the return over the first hand's travel.
  const travel: number = AutoMovieMotionHumanReach.prepareMeasure(context, {
    limb: `${first}Arm`,
    side: first,
    target: siteOf(firstGoal),
    effector: firstGoal.effector,
  })(0).travel;
  const strokes: number =
    stroke === null
      ? 0
      : duration !== undefined
        ? duration * count
        : AutoMovieMotionHumanRepeat.length(context, { stroke, count });
  const phases: IAutoMovieMotionHumanPhases<TouchInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "approach", length: { type: "transport", reach: travel }, event: false },
        { name: "strokeStart", length: strokes, fixed: true },
        { name: "strokeEnd", length: hold, still: true },
        { name: "relax", length: { type: "transport", reach: travel } },
      ],
      names: { strokeStart: "ready" },
      ...(p.manner === undefined ? {} : { manner: p.manner }),
    });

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
  ): IAutoMovieMotionHumanReach.IArm<TouchInstant> => {
    const own: IAutoMovieMotionHumanRepeat.IStroke | null =
      side === first ? stroke : strokeOf(goal);
    const arm: IAutoMovieMotionHumanReach.IArm<TouchInstant> = {
      phases,
      side,
      stages:
        own === null
          ? [
              {
                type: "goal",
                goal,
                start: "strokeStart",
                end: "relax",
                ...(side === first && exact ? { touch: true as const } : {}),
              },
            ]
          : [
              {
                type: "stroke",
                stroke: own,
                effector: goal.effector,
                count,
                start: "strokeStart",
                end: "strokeEnd",
              },
              // The hold after the strokes: the goal reached again by `relax`,
              // a stage opening only after the stroke stage is left.
              ...(hold > 0
                ? [{ type: "goal" as const, goal, start: "relax" as const }]
                : []),
            ],
      back: "end",
      recourse,
      upright: "end",
      elbow: p.elbow === "level" ? { type: "level" } : { type: "strain" },
    };
    if (p.prop === undefined || side !== first) arm.shape = used.shape;
    const rests: IAutoMovieMotionHumanArmCarry.ICarryRest[] =
      side === first ? carried.first : carried.other;
    if (rests.length !== 0) arm.rests = rests;
    return arm;
  };
  const parts: IAutoMovieMotionHumanPreparedPart[] = [
    otherGoal === undefined
      ? AutoMovieMotionHumanReach.arm(context, armOf(first, firstGoal))
      : AutoMovieMotionHumanReach.both(context, {
          left: armOf("left", first === "left" ? firstGoal : otherGoal),
          right: armOf("right", first === "right" ? firstGoal : otherGoal),
        }),
  ];
  if (p.balance !== undefined)
    parts.push(
      AutoMovieMotionHumanBalance.keep(context, {
        phases,
        ...(p.balance.by === undefined ? {} : { by: p.balance.by }),
        start: "start",
        end: "end",
      }),
    );
  if (p.tracking === "observed" && context.settled === true)
    parts.push(
      prepareObservedTouchVerification(
        context,
        first,
        used.surface,
        firstGoal,
        phases.time("strokeEnd"),
      ),
    );
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    decisive: "strokeStart",
    parts,
  };
}

/*
 * One hand's hold of a prop affordance that declares a grip (a rail's bar, a
 * handle): the hand takes it as a grip does, holds it for the touch's `hold`
 * and lets go at `relax`, without carrying the prop
 * (`AutoMovieMotionHumanGrip.on`).
 */
function gripped(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTouch.IParams>,
  target: IAutoMovieMotionFrameTargetSite,
  side: AutoMovieHumanSide,
  hold: number,
): IAutoMovieMotionHumanAuthoring.IPrepare {
  const travel: number = AutoMovieMotionHumanReach.prepareMeasure(context, {
    limb: `${side}Arm`,
    side,
    target,
  })(0).travel;
  const phases: IAutoMovieMotionHumanPhases<GripInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "reach", length: { type: "transport", reach: travel }, event: false },
        { name: "strokeStart", length: hold, still: true },
        { name: "relax", length: { type: "transport", reach: travel } },
      ],
      names: { strokeStart: "ready", relax: "strokeEnd" },
    });
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    decisive: "strokeStart",
    parts: [
      AutoMovieMotionHumanGrip.on(context, {
        phases,
        target,
        side,
        start: "start",
        time: "strokeStart",
        release: "relax",
        back: "end",
      }),
    ],
  };
}

/*
 * A touch target as a frame: a person's region or the performer's own as a
 * site on that body, a prop's point as a site on the prop, a point in the
 * world, the performer's frame or stature-scaled performer frame, and a
 * shadow touch at the default place ahead.
 */
function frameOf(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionTarget,
): IAutoMovieMotionFrameTarget {
  switch (target.kind) {
    case "person":
      return target.subject === context.subject
        ? { type: "site", site: target.region }
        : { type: "site", entity: target.subject, site: target.region };
    case "self":
      return { type: "site", site: target.region };
    case "prop":
      return { type: "site", entity: target.subject, site: target.point };
    case "point":
      return target.frame === "world"
        ? { type: "world", transform: { position: target.at, rotation: IDENTITY } }
        : {
            type: "offset",
            of: { type: "root" },
            transform: {
              position:
                target.frame === "performer"
                  ? target.at
                  : {
                      x: target.at.x * context.body.measure.stature,
                      y: target.at.y * context.body.measure.stature,
                      z: target.at.z * context.body.measure.stature,
                    },
              rotation: IDENTITY,
            },
          };
    case "none":
      return { type: "place", name: "ahead" };
  }
}

/*
 * The first goal, with a hand-dependent site chosen on that hand's shoulder.
 */
function prepareSitedFrame(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTouch.IParams>,
  placement: IAutoMovieMotionHumanTouchSiteSite | undefined,
): (side: AutoMovieHumanSide) => IAutoMovieMotionFrameTarget {
  const { target } = context.params;
  if (
    placement === undefined ||
    (placement.type === "offset" &&
      (placement.up ?? 0) === 0 &&
      (placement.out ?? 0) === 0)
  ) {
    const frame: IAutoMovieMotionFrameTarget = frameOf(context, target);
    return () => frame;
  }
  if (placement.type === "along") {
    const distance: number = touchSite.along(context, target, placement.along);
    const placed: IAutoMovieMotionFrameTarget = {
      type: "offset",
      of: frameOf(context, target),
      transform: {
        position: { x: distance, y: 0, z: 0 },
        rotation: IDENTITY,
      },
    };
    return () => placed;
  }
  const of: IAutoMovieMotionFrameTargetSurfacePatch.IHumanCentre =
    target.kind === "point" || target.kind === "none"
      ? target
      : frameOf(context, target);
  if (placement.type === "reach")
    return (side: AutoMovieHumanSide): IAutoMovieMotionFrameTarget =>
      AutoMovieMotionHumanFrame.surfacePatch(context, {
        of,
        placement: {
          type: "nearest",
          radius: placement.within,
          toward: { type: "link", link: `${side}UpperArm` },
        },
        axis: "site.within",
      });
  const placed: IAutoMovieMotionFrameTarget =
    AutoMovieMotionHumanFrame.surfacePatch(context, {
      of,
      placement:
        placement.type === "draw"
          ? { type: "draw", radius: placement.draw, series: "site" }
          : { type: "offset", up: placement.up ?? 0, out: placement.out ?? 0 },
      axis: "site.draw",
    });
  return () => placed;
}

/*
 * The declared rests of both arms, its side exchanged when the left hand leads,
 * read from the list once.
 */
function restsOf(
  rests: readonly IAutoMovieMotionHumanTouchContacts.IDeclared[] | undefined,
  first: AutoMovieHumanSide,
): ICarried {
  const carried: ICarried = { first: [], other: [] };
  for (const r of rests ?? [])
    (r.hand === "first" ? carried.first : carried.other).push({
      part: r.part,
      on:
        first === "right"
          ? r.on
          : r.on.startsWith("left")
            ? `right${r.on.slice(4)}`
            : r.on.startsWith("right")
              ? `left${r.on.slice(5)}`
              : r.on,
    });
  return carried;
}

/*
 * The declared rests of the first hand's arm and of the other's.
 */
interface ICarried {
  first: IAutoMovieMotionHumanArmCarry.ICarryRest[];
  other: IAutoMovieMotionHumanArmCarry.ICarryRest[];
}

/*
 * One kind's stroke on the region, in hand lengths: the lift off the region
 * along its normal and the travel along it.
 */
interface IForm {
  lift: number;
  travel: number;
  still: boolean;
}

/*
 * Each kind's lift and travel, hand lengths (provisional): a tap lifts a
 * quarter of the hand, a pat half; a stroke travels a fifth, a rub a quarter,
 * a scratch 0.08; a press, a squeeze and a hold rest still.
 */
const FORMS: Readonly<Record<IAutoMovieMotionHumanTouchForm.Kind, IForm>> = {
  tap: { lift: 0.25, travel: 0, still: false },
  pat: { lift: 0.5, travel: 0, still: false },
  stroke: { lift: 0, travel: 0.2, still: false },
  rub: { lift: 0, travel: 0.25, still: false },
  press: { lift: 0, travel: 0, still: true },
  squeeze: { lift: 0, travel: 0, still: true },
  hold: { lift: 0, travel: 0, still: true },
  scratch: { lift: 0, travel: 0.08, still: false },
};

/*
 * No turn.
 */
const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

/*
 * The touch's instants.
 */
type TouchInstant =
  | "start"
  | "approach"
  | "strokeStart"
  | "strokeEnd"
  | "relax"
  | "end";

/*
 * The gripped hold's instants.
 */
type GripInstant = "start" | "reach" | "strokeStart" | "relax" | "end";
