import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionFrameTargetSurface,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPerformanceAim,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSupport,
  IAutoMovieMotionTarget,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import type { IHangBracedHold } from "../locomotion/IHangBracedHold";
import type { IHangBracedStance } from "../locomotion/IHangBracedStance";
import type { ISupportTrajectoryTrajectory } from "../support-contacts/ISupportTrajectoryTrajectory";
import { planHangBraced } from "../locomotion/planHangBraced";
import { planSupport } from "../support-contacts/planSupport";
import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { planHumanAction } from "../action-preparation/planHumanAction";
import type { IStationaryHangOpening } from "../container-opening/IStationaryHangOpening";
import { stagedHangHoldName } from "./stagedHangHoldName";

/**
 * A hang's plan: its stances' holds staged by name and solved by the support
 * law, or in closed form for a rigid frame braced by both hands and both feet.
 * A fixed station requires the planned point to stay on its authored prop.
 */
export function planHumanHang(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IHang<string>,
  stationaryHandWaypoints?: (
    before: IAutoMovieVector3,
    after: IAutoMovieVector3,
  ) => readonly IAutoMovieVector3[],
  fixedStations: boolean | IStationaryHangOpening = false,
): IHumanPlan {
  if (props.stances.length === 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "stances",
      value: 0,
      reason: "a hang needs a stance to hang in",
      fix: "give at least one stance with its holds",
    });
  const opening: IStationaryHangOpening | undefined =
    typeof fixedStations === "object" ? fixedStations : undefined;
  const ordinary: boolean = stationaryHandWaypoints === undefined && !fixedStations;
  const paired: IHangParentRead | undefined =
    ordinary && props.braced !== true
      ? prepareHangParentRead(context, props.stances)
      : undefined;
  const { stances, staged: places, end }: IStanced = stanced(
    paired?.context ?? context,
    props,
    opening,
  );
  const staged: readonly IStaged[] = ordinary
    ? places
    : places.map((place): IStaged => {
        const frame: IAutoMovieRigidTransform = place.frame(0);
        return { ...place, frame: (): IAutoMovieRigidTransform => frame };
      });
  // A rigid frame braced by both hands and both feet in every stance is
  // planned in closed form; any other hang by the support law's keys.
  if (props.braced === true && stationaryHandWaypoints === undefined && !fixedStations) {
    const braced: IHangBracedStance[] | null = bracedStances(
      context,
      props,
      staged,
    );
    if (braced !== null)
      return frictional(
        context,
        props,
        planHangBraced(context, props.phases.clock, braced),
      );
  }
  // The last stance holds to the phases' end as one more stance on the same
  // holds, so the support law's own clock lasts the phases.
  const rest: number = props.phases.end - end;
  const last: IAutoMovieMotionHumanSupport.IStance = stances.at(-1)!;
  const trajectory: ISupportTrajectoryTrajectory | undefined =
    ordinary
    ? undefined
    : {
        ...(fixedStations
          ? {
              fixedStation: (contact: IAutoMovieMotionHumanSupport.IContact): boolean =>
                contact.target !== "on" && contact.target?.kind === "prop",
              ...(opening === undefined ? {} : { openingStance: true }),
            }
          : {}),
        via(before, after): readonly IAutoMovieVector3[] | undefined {
          if (stationaryHandWaypoints === undefined ||
            !after.part.endsWith("Hand") || before.target === "on" || before.target?.kind !== "prop" ||
            after.target === "on" || after.target?.kind !== "prop") return undefined;
          const start: IStaged | undefined = stagedAt(staged, before.target.subject, before.target.point);
          const finish: IStaged | undefined = stagedAt(staged, after.target.subject, after.target.point);
          return start === undefined || finish === undefined
            ? undefined
            : stationaryHandWaypoints(start.frame(0).position, finish.frame(0).position);
        },
      };
  const support: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupport.IParams> = {
    ...context,
    prepareAim: (
      target: IAutoMovieMotionTarget,
    ): ((t: number) => IAutoMovieMotionHumanPerformanceAim.IResult) => {
      if (target.kind !== "prop") return context.prepareAim(target);
      const place: IStaged | undefined = stagedAt(staged, target.subject, target.point);
      if (place === undefined) return context.prepareAim(target);
      return (t: number): IAutoMovieMotionHumanPerformanceAim.IResult => {
        const frame: IAutoMovieRigidTransform = place.frame(t - context.offset);
        return {
          point: frame.position,
          normal: AutoMovieEngineQuaternion.rotateVector(frame.rotation, UP),
        };
      };
    },
    params: {
      stances:
        rest > 0
          ? [
              ...stances,
              {
                contacts: last.contacts.map(
                  (
                    contact: IAutoMovieMotionHumanSupport.IContact,
                  ): IAutoMovieMotionHumanSupport.IContact => ({
                    part: contact.part,
                    target: contact.target,
                    kind: contact.kind,
                  }),
                ),
                duration: rest,
                event: HELD,
                ...(last.prefer === undefined ? {} : { prefer: last.prefer }),
                ...(last.turn === undefined ? {} : { turn: last.turn }),
              },
            ]
          : stances,
    },
  };
  let plan: IAutoMovieMotionHumanActionPlan;
  try {
    plan = planSupport(support, trajectory, props.braced === true);
  } finally {
    paired?.release();
  }
  return frictional(context, props, plan);
}

/** Share one rigid parent between two named sites during support preparation. */
function prepareHangParentRead(
  context: IAutoMovieMotionHumanActionContext,
  stances: readonly IAutoMovieMotionHumanBase.IHangStance<string>[],
): IHangParentRead | undefined {
  const holds: readonly IAutoMovieMotionHumanBase.IHold[] | undefined =
    stances.length === 1 ? stances[0]!.holds : undefined;
  if (holds?.length !== 2) return undefined;
  const a: IAutoMovieMotionHumanBase.IHoldTarget = holds[0]!.target;
  const b: IAutoMovieMotionHumanBase.IHoldTarget = holds[1]!.target;
  if (
    a.type !== "site" || b.type !== "site" || a.site === b.site ||
    a.entity === undefined || a.entity !== b.entity || a.entity === context.subject
  ) return undefined;

  let active: boolean = true;
  let previous: IHangParentSample | undefined;
  return {
    context: {
      ...context,
      performer: (subject: string) => context.performer(subject),
      prop(subject: string): IAutoMovieMotionHumanPropReader {
        const reader: IAutoMovieMotionHumanPropReader = context.prop(subject);
        if ("prepareSite" in reader) return reader;
        const site: IAutoMovieMotionHumanPropReader = {
          prop: reader.prop,
          restsThrough: (time: number): boolean => reader.restsThrough?.(time) ?? false,
          frame(time: number): IAutoMovieRigidTransform {
            if (!active) return reader.frame(time);
            const read: IAutoMovieMotionHumanPropReader["frame"] = reader.frame;
            const prop: IAutoMovieMotionHumanProp = reader.prop;
            if (
              previous !== undefined &&
              previous.site !== site &&
              previous.reader === reader &&
              previous.read === read &&
              previous.prop === prop &&
              Object.is(previous.time, time)
            ) {
              const frame: IAutoMovieRigidTransform = previous.frame;
              previous = undefined;
              return frame;
            }
            const sampled: IAutoMovieRigidTransform = read.call(reader, time);
            const frame: IAutoMovieRigidTransform = {
              position: { ...sampled.position },
              rotation: { ...sampled.rotation },
            };
            previous = { site, reader, read, prop, time, frame };
            return frame;
          },
        };
        return site;
      },
    },
    release(): void {
      active = false;
      previous = undefined;
    },
  };
}

interface IHangParentRead {
  context: IAutoMovieMotionHumanActionContext;
  release(): void;
}

interface IHangParentSample {
  site: IAutoMovieMotionHumanPropReader;
  reader: IAutoMovieMotionHumanPropReader;
  read: IAutoMovieMotionHumanPropReader["frame"];
  prop: IAutoMovieMotionHumanProp;
  time: number;
  frame: IAutoMovieRigidTransform;
}

/**
 * A hang's stances as the support law's, the places their holds are staged at,
 * and the second the last one is taken.
 */
interface IStanced {
  stances: readonly IAutoMovieMotionHumanSupport.IStance[];
  staged: readonly IStaged[];
  end: number;
}

/**
 * A hold's place, staged under its own name and read by the frame owner, so a
 * rung, a rail, a branch (an affordance) or a point offset from one is aimed at
 * like a named contact point; its outward normal is +Y.
 */
interface IStaged {
  subject: string;
  name: string;
  frame: (t: number) => IAutoMovieRigidTransform;
}

/**
 * The place staged under a name.
 */
function stagedAt(
  staged: readonly IStaged[],
  subject: string,
  name: string,
): IStaged | undefined {
  return staged.find(
    (place) => place.subject === subject && place.name === name,
  );
}

/**
 * A hang's stances in the order of their instants, each on its holds.
 */
function stanced(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IHang<string>,
  opening: IStationaryHangOpening | undefined,
): IStanced {
  const stances: IAutoMovieMotionHumanSupport.IStance[] = [];
  const staged: IStaged[] = [];
  let opened: number = 0;
  const course: readonly IAutoMovieMotionHumanBase.IHangStance<string>[] =
    opening === undefined
      ? props.stances
      : [{ ...opening, time: "start" }, ...props.stances];
  for (const [i, stance] of course.entries()) {
    const at: number = props.phases.time(stance.time);
    if (!(at > opened) && !(i === 0 && opening !== undefined && at === 0))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `stances[${i}].at`,
        value: stance.time,
        feasible: {
          kind: "range",
          minimum: opened,
          maximum: null,
          unit: "s",
          open: "minimum",
        },
        reason: `"${stance.time}" falls at ${at.toFixed(3)} s, not after ${opened.toFixed(3)} s`,
        fix: "order the stances by their instants",
      });
    if (stance.holds.length === 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `stances[${i}].holds`,
        value: 0,
        reason: "a stance bears on nothing",
        fix: "give each stance at least one hold",
      });
    const holds: readonly IHeld[] = stance.holds.map(
      (hold: IAutoMovieMotionHumanBase.IHold, j: number): IHeld =>
        held(context, hold, `stances[${i}].holds[${j}].target`, staged),
    );
    stances.push({
      contacts: holds.map(
        ({ contact }: IHeld): IAutoMovieMotionHumanSupport.IContact => contact,
      ),
      duration: at - opened,
      event: stance.time,
      ...(stance.free === undefined
        ? {}
        : { free: stance.free.map(holdPart) }),
      ...(stance.prefer === undefined ? {} : { prefer: stance.prefer }),
      ...(stance.turn === undefined ? {} : { turn: stance.turn }),
    });
    opened = at;
  }
  return { stances, staged, end: opened };
}

/** A hold as the support law's contact, and the place staged for it. */
interface IHeld {
  contact: IAutoMovieMotionHumanSupport.IContact;
}

/**
 * A hang's hold as the support law's contact: its part, its place staged under
 * a name of its own on the entity that owns the site, and how it touches. A
 * hold bears on another entity's site; the performer's own body is no hold.
 */
function held(
  context: IAutoMovieMotionHumanActionContext,
  hold: IAutoMovieMotionHumanBase.IHold,
  axis: string,
  staged: IStaged[],
): IHeld {
  const kind: "grip" | "bear" =
    hold.kind ?? (hold.effector.type === "hand" ? "grip" : "bear");
  const target: IAutoMovieMotionHumanBase.IHoldTarget = hold.target;
  const anchor: HoldAnchor = holdAnchor(target);
  // The floor under a point, or a frame offset from it (an inclined plate),
  // is a fixed world point with its normal, read once.
  if (anchor.type === "surface") {
    const ground: IAutoMovieRigidTransform =
      AutoMovieMotionHumanFrame.prepareAt(context, { target })(0);
    return {
      contact: {
        part: holdPart(hold.effector),
        target: {
          kind: "point",
          frame: "world",
          at: ground.position,
          normal: AutoMovieEngineQuaternion.rotateVector(ground.rotation, UP),
        },
        kind,
        ...(hold.step === true ? { step: true } : {}),
      },
    };
  }
  if (anchor.entity === undefined || anchor.entity === context.subject)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis,
      value: anchor.site,
      reason: "a hang's hold names a site of the performer's own body",
      fix: "name the entity whose rung, rail, branch or rope the hold takes",
    });
  const name: string = stagedHangHoldName(anchor.site, target);
  if (stagedAt(staged, anchor.entity, name) === undefined)
    staged.push({
      subject: anchor.entity,
      name,
      frame: AutoMovieMotionHumanFrame.prepareAt(context, { target }),
    });
  return {
    contact: {
      part: holdPart(hold.effector),
      target: { kind: "prop", subject: anchor.entity, point: name },
      kind,
      ...(hold.step === true ? { step: true } : {}),
    },
  };
}

/**
 * A braced hang's stances for the closed-form solver: each limb's hold read
 * once at the action's start (a braced frame is fixed), or null when a stance
 * does not hold both hands and both feet.
 */
function bracedStances(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IHang<string>,
  staged: readonly IStaged[],
): IHangBracedStance[] | null {
  const out: IHangBracedStance[] = [];
  for (const stance of props.stances) {
    let leftHand: IHangBracedHold | undefined;
    let rightHand: IHangBracedHold | undefined;
    let leftFoot: IHangBracedHold | undefined;
    let rightFoot: IHangBracedHold | undefined;
    for (const hold of stance.holds) {
      const { effector } = hold;
      if (effector.type !== "hand" && effector.type !== "foot") return null;
      const held: IHangBracedHold = bracedHold(context, hold, staged);
      if (effector.type === "hand")
        if (effector.side === "left") leftHand = held;
        else rightHand = held;
      else if (effector.side === "left") leftFoot = held;
      else rightFoot = held;
    }
    if (
      leftHand === undefined ||
      rightHand === undefined ||
      leftFoot === undefined ||
      rightFoot === undefined
    )
      return null;
    out.push({
      time: props.phases.time(stance.time),
      holds: { leftHand, rightHand, leftFoot, rightFoot },
    });
  }
  return out;
}

/**
 * A braced hold's place and frame as the action starts.
 */
function bracedHold(
  context: IAutoMovieMotionHumanActionContext,
  hold: IAutoMovieMotionHumanBase.IHold,
  staged: readonly IStaged[],
): IHangBracedHold {
  const { target } = hold;
  const anchor: HoldAnchor = holdAnchor(target);
  const name: string | undefined =
    anchor.type === "site"
      ? stagedHangHoldName(anchor.site, target)
      : undefined;
  const place: IStaged | undefined =
    anchor.type === "site"
      ? stagedAt(staged, anchor.entity!, name!)
      : undefined;
  const frame: IAutoMovieRigidTransform = (
    place?.frame ?? AutoMovieMotionHumanFrame.prepareAt(context, { target })
  )(0);
  return {
    point: frame.position,
    normal: AutoMovieEngineQuaternion.rotateVector(frame.rotation, UP),
    along: AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
      x: 1,
      y: 0,
      z: 0,
    }),
    floor: target.type === "surface",
    kind: hold.kind ?? (hold.effector.type === "hand" ? "grip" : "bear"),
    step: hold.step === true,
    support:
      anchor.type === "surface"
        ? { kind: "ground" }
        : { kind: "prop", subject: anchor.entity!, point: name! },
  };
}

type HoldAnchor =
  | IAutoMovieMotionFrameTargetSite
  | IAutoMovieMotionFrameTargetSurface;

function holdAnchor(target: IAutoMovieMotionHumanBase.IHoldTarget): HoldAnchor {
  return target.type === "offset" ? target.of : target;
}

/**
 * The support law's part for a hold's effector.
 */
function holdPart(
  effector: IAutoMovieMotionHumanBase.IHoldEffector,
): IAutoMovieMotionHumanSupport.Part {
  if (effector.type === "pelvis") return "seat";
  const left: boolean = effector.side === "left";
  return effector.type === "hand"
    ? left
      ? "leftHand"
      : "rightHand"
    : effector.type === "foot"
      ? left
        ? "leftFoot"
        : "rightFoot"
      : left
        ? "leftKnee"
        : "rightKnee";
}

/**
 * The event of the stance that holds a hang's last holds to the phases' end.
 */
const HELD: string = "held";

/**
 * A site frame's outward axis.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/**
 * A hang plan checked against its holds' friction cones: every window of a
 * hold that states a friction, while it bears before any grip takes the body,
 * is read at its middle, and the line from the effector to the hips there must
 * lean off the hold's outward normal by no more than `atan(friction)`.
 * Parameter context: The act's context.
 * Parameter props: The hang.
 * Parameter plan: The planned hang.
 * Returns: The same plan.
 * When a hold leans outside its friction cone.
 */
function frictional(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IHang<string>,
  plan: IAutoMovieMotionHumanActionPlan,
): IHumanPlan {
  const rubbing: readonly IRubbing[] = props.stances.flatMap(
    (
      stance: IAutoMovieMotionHumanBase.IHangStance<string>,
      i: number,
    ): IRubbing[] =>
      stance.holds.flatMap(
        (hold: IAutoMovieMotionHumanBase.IHold, j: number): IRubbing[] =>
          hold.friction === undefined
            ? []
            : [
                {
                  time: props.phases.time(stance.time),
                  part: holdPart(hold.effector),
                  bone: frictionBone(hold.effector),
                  friction: hold.friction,
                  frame: AutoMovieMotionHumanFrame.prepareAt(context, {
                    target: hold.target,
                  }),
                  axis: `stances[${i}].holds[${j}].friction`,
                },
              ],
      ),
  );
  if (rubbing.length === 0) return planHumanAction(plan, context);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(context.body);
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(
    context.body,
  );
  // Once a grip holds the body, the line to the hips is no longer the bearing
  // effector's force.
  const gripped: number = plan.contacts.reduce(
    (least: number, window: IAutoMovieMotionHumanContactWindow): number =>
      window.kind === "grip" ? Math.min(least, window.start) : least,
    1,
  );
  for (const window of plan.contacts) {
    if (window.kind === "grip" || window.start >= gripped) continue;
    const middle: number =
      ((window.start + Math.min(window.end, gripped)) / 2) * plan.end;
    // The rubbing hold this window bears: its part's, stanced nearest.
    const own: IRubbing | undefined = rubbing.reduce(
      (
        nearest: IRubbing | undefined,
        next: IRubbing,
      ): IRubbing | undefined =>
        next.part === window.part &&
        (nearest === undefined ||
          Math.abs(next.time - middle) < Math.abs(nearest.time - middle))
          ? next
          : nearest,
      undefined,
    );
    // A seat bears the pelvis itself: no limb leans off its normal.
    if (own === undefined || own.bone === undefined) continue;
    const bones: IAutoMovieResolvedBones = posed(
      resolve(plan.posture(middle)).pose,
    );
    const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      bones[AutoMovieEngineBoneIndex.hips]!.worldPosition,
      bones[own.bone]!.worldPosition,
    );
    const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      own.frame(middle).rotation,
      UP,
    );
    const along: number = AutoMovieEngineVector3.dot(line, normal);
    const across: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(
        line,
        AutoMovieEngineVector3.scale(normal, along),
      ),
    );
    const lean: number = (Math.atan2(across, along) * 180) / Math.PI;
    if (along <= 0 || across / along > own.friction)
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: own.axis,
        value: own.friction,
        feasible: {
          kind: "range",
          minimum: across / Math.max(along, Number.MIN_VALUE),
          maximum: null,
          unit: "",
        },
        reason: `the ${window.part} leans ${lean.toFixed(1)} degrees off its hold's normal, outside its friction cone of ${((Math.atan(own.friction) * 180) / Math.PI).toFixed(1)} degrees`,
        fix: "set the hold nearer under the hips, or bear on a rougher surface",
      });
  }
  return planHumanAction(plan, context);
}

/**
 * The index of the bone a hold's effector bears through for its friction cone:
 * the toes' joint of a foot, the shin of a knee, the hand; none for the pelvis.
 */
function frictionBone(
  effector: IAutoMovieMotionHumanBase.IHoldEffector,
): number | undefined {
  if (effector.type === "pelvis") return undefined;
  const left: boolean = effector.side === "left";
  return effector.type === "foot"
    ? left
      ? AutoMovieEngineBoneIndex.leftToes
      : AutoMovieEngineBoneIndex.rightToes
    : effector.type === "knee"
      ? left
        ? AutoMovieEngineBoneIndex.leftLowerLeg
        : AutoMovieEngineBoneIndex.rightLowerLeg
      : left
        ? AutoMovieEngineBoneIndex.leftHand
        : AutoMovieEngineBoneIndex.rightHand;
}

/**
 * A hold whose friction lets it rub along its rail: the second its stance
 * takes it, its part, the bone it bears through, its friction, its place's
 * frame at a second, and the axis it is refused on.
 */
interface IRubbing {
  time: number;
  part: IAutoMovieMotionHumanSupport.Part;
  bone: number | undefined;
  friction: number;
  frame: (t: number) => IAutoMovieRigidTransform;
  axis: string;
}
