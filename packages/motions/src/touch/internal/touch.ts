import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionName,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanArmCarry,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanRepeat,
  IAutoMovieMotionHumanTouch,
  IAutoMovieMotionHumanTouchContacts,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieMotionHumanTouchEffectors,
  IAutoMovieMotionHumanTouchForm,
  IAutoMovieMotionTarget,
  IAutoMovieMotionTargetProp,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBalance } from "../../authoring/AutoMovieMotionHumanBalance";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRepeat } from "../../authoring/AutoMovieMotionHumanRepeat";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { touchEffectors } from "./touchEffectors";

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
   * The touch law.
   */
  const LAW: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanTouch.IParams> =
    AutoMovieMotionHumanAuthoring.law({
      name,
      interrupts,
      overlay,
      plan: (
        context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTouch.IParams>,
      ): IAutoMovieMotionHumanAuthoring.IAct => act(context, undefined),
    });

  /*
   * Plan a touch: the law's plan, the field a law carries.
   * When the count is not a positive whole number, the hold is negative, the
   * clearance is not positive, the region is out of reach, `prop` names a prop
   * the hand does not hold or a point it lacks, or observed tracking is asked
   * of anything but one bare hand on a prop.
   */
  export const plan: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanTouch.IParams>["plan"] =
    LAW.plan;

  /*
   * The touch law with each repetition lasting a given time, for a row whose
   * stroke is measured on its own (a flick) rather than paced by the
   * repetition owner. Internal to the rows; it adds no parameter to the
   * touch's schema.
   * Parameter duration: Each repetition's length, seconds.
   * Returns: The law, the touch's name, cancel table and refusals with the
   * repetition fixed.
   */
  export function stroked(
    duration: number,
  ): IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanTouch.IParams> {
    return AutoMovieMotionHumanAuthoring.law({
      name,
      interrupts,
      overlay,
      plan: (
        context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTouch.IParams>,
      ): IAutoMovieMotionHumanAuthoring.IAct => act(context, duration),
    });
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
): IAutoMovieMotionHumanAuthoring.IAct {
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
  const target: IAutoMovieMotionFrameTarget = frameOf(context, p.target);
  const used: IAutoMovieMotionHumanTouchEffector.IEffector =
    touch.EFFECTORS[p.effector ?? "palm"];
  const probe: IAutoMovieMotionHumanEffectorGoal = {
    effector: { type: "hand", side: "right", surface: used.surface },
    target,
  };
  const first: AutoMovieHumanSide =
    p.hand ?? AutoMovieMotionHumanReach.side(context, { goal: probe });

  // One hand's hold of an affordance with a grip takes it as a grip does.
  if (
    kind === "hold" &&
    p.target.kind === "prop" &&
    p.prop === undefined &&
    p.other === undefined &&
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
    if (p.clear !== undefined)
      goal.offset = {
        position: { x: 0, y: p.clear * context.body.measure.hand, z: 0 },
        rotation: IDENTITY,
      };
    return goal;
  };
  const firstGoal: IAutoMovieMotionHumanEffectorGoal = goalOf(first, target);
  const otherGoal: IAutoMovieMotionHumanEffectorGoal | undefined =
    p.other === undefined
      ? undefined
      : goalOf(second, frameOf(context, p.other));

  const strokeOf = (
    goal: IAutoMovieMotionHumanEffectorGoal,
  ): IAutoMovieMotionHumanRepeat.IStroke | null =>
    form.lift > 0
      ? {
          type: "between",
          from: goal,
          to: {
            ...goal,
            offset: {
              position: { x: 0, y: form.lift * context.body.measure.hand, z: 0 },
              rotation: IDENTITY,
            },
          },
        }
      : form.travel > 0
        ? {
            type: "slide",
            goal: goal.target,
            along: p.tangent === "across" ? ACROSS : UP,
            travel: form.travel * context.body.measure.hand,
          }
        : null;
  const stroke: IAutoMovieMotionHumanRepeat.IStroke | null = strokeOf(firstGoal);

  // The approach and the return over the first hand's travel.
  const travel: number = AutoMovieMotionHumanReach.measure(context, {
    limb: `${first}Arm`,
    side: first,
    target,
    seconds: 0,
    effector: firstGoal.effector,
  }).travel;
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
  const recourse: readonly IAutoMovieMotionHumanReach.Recourse[] =
    grounded && p.target.kind !== "self"
      ? ["rise", "lean", "turn", "step"]
      : ["lean"];
  // The declared rests of each arm, its side exchanged when the left hand
  // leads.
  const carried: ICarried = restsOf(p.rests, first);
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
          ? [{ type: "goal", goal, start: "strokeStart", end: "relax" }]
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
                ? [{ type: "goal" as const, goal, at: "relax" as const }]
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
  const parts: IAutoMovieMotionHumanAuthoring.IPart[] = [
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
): IAutoMovieMotionHumanAuthoring.IAct {
  const travel: number = AutoMovieMotionHumanReach.measure(context, {
    limb: `${side}Arm`,
    side,
    target,
    seconds: 0,
  }).travel;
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
 * The region's frame axes a stroke travels along: up the surface toward the
 * head, or across it.
 */
const UP = { x: 0, y: 0, z: 1 } as const;
const ACROSS = { x: 1, y: 0, z: 0 } as const;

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
