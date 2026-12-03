import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanClasp,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanArmAnglesAngles } from "../../compose/internal/prepareHumanArmAnglesAngles";
import { trajectoryArmGoal } from "../../compose/internal/trajectoryArmGoal";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanClaspData } from "./HumanClaspData";
import { HumanMountedFrame } from "./HumanMountedFrame";
import { HumanUnseatPose } from "./HumanUnseatPose";

/*
 * Hold on with the hands (`IAutoMovieMotionHumanClasp`): the entry posture
 * carried by its own carrier's contact, or standing where it is, while each
 * named hand reaches its hold over `REACH` and follows it: a partner's
 * displayed bone or another prop's moving contact. Register `HumanClasp` to use
 * it.
 *
 * The author gives `seconds`; the hand's reach to its hold is provisional
 * (`HumanClasp`); a handshake, a held hand.
 */
export const HumanClasp: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanClasp> =
  {
    name: "clasp",
    interrupts: {
      any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
    },
    plan: planHumanClasp,
  };

/*
 * Admit the holds, then sample.
 */
function planHumanClasp(context: Context): IAutoMovieMotionHumanActionPlan {
  const params: IAutoMovieMotionHumanClasp = context.params;
  AutoMovieMotionHumanRefusal.Bound.above("duration", params.duration, 0, "s");
  const sides: AutoMovieHumanSide[] = (["left", "right"] as const).filter(
    (side: AutoMovieHumanSide): boolean => params[side] !== undefined,
  );
  if (sides.length === 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "left",
      value: undefined,
      feasible: null,
      reason: "a clasp holds on with at least one hand",
      fix: "name what the left or the right hand holds",
    });
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const carrier: HumanMountedFrame.Reader | undefined =
    // Saved clasps carry no tag; the carrier field marks the mounted mode.
    params.on !== undefined
      ? HumanMountedFrame(context.prop(params.on), params.on, params.frame)
      : undefined;
  const origin: IAutoMovieRigidTransform | undefined = carrier?.(
    context.offset,
  );
  const duration: number = params.duration;
  const windows: IAutoMovieMotionHumanContactWindow[] = sides.map(
    (side: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow => {
      const hold: IAutoMovieMotionHumanClasp.IHold = params[side]!;
      return {
        part: `${side}Hand`,
        kind: "grip",
        start: Math.min(1, HumanClaspData.REACH / duration),
        end: 1,
        support:
          hold.contact !== undefined
            ? { kind: "prop", subject: hold.subject }
            : { kind: "person", subject: hold.subject, bone: hold.bone },
      };
    },
  );
  const goals: IAutoMovieMotionHumanActionPlan = {
    end: duration,
    events: [
      { name: "held", time: Math.min(duration, HumanClaspData.REACH) },
    ],
    contacts: [
      ...windows,
      ...(params.on === undefined
        ? []
        : [
            {
              part: "seat",
              kind: "seat",
              start: 0,
              end: 1,
              support: { kind: "prop", subject: params.on },
            } satisfies IAutoMovieMotionHumanContactWindow,
          ]),
    ],
    base: context.entry.base,
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const film: number =
        context.offset + Math.max(0, Math.min(duration, t));
      let shown: IAutoMovieMotionHumanPosture =
        carrier === undefined
          ? entry
          : HumanMountedFrame.move(entry, origin!, carrier(film));
      for (const [i, side] of sides.entries())
        shown = reaches[side](shown, points[i]!(film), 1);
      return shown;
    },
  };
  // The arms are laid as planned trajectories on these holds: the reach over `REACH`, then the hold, so no instant refits them afresh.
  const span: IAutoMovieMotionHumanArmPlanned.ISpan = {
    start: 0,
    ready: Math.min(HumanClaspData.REACH, duration),
    relax: duration,
    end: duration,
  };
  function rest(side: AutoMovieHumanSide) {
    return prepareHumanArmAnglesAngles(side)(context.entry.pose);
  }
  // Each hold's prop or partner is read where the posture is first read, by
  // the arms' trajectory below: everything made above it (the windows, the
  // events, the contacts, the span) refuses nothing, so the refusal of an
  // unknown subject falls where it did, and the holds are read in the hands'
  // order.
  const points: ((t: number) => IAutoMovieVector3)[] = sides.map(
    (side: AutoMovieHumanSide): ((t: number) => IAutoMovieVector3) => {
      const hold: IAutoMovieMotionHumanClasp.IHold = params[side]!;
      // A partner's bone is held on the body's surface
      // (`HumanMountedFrame.preparePartnerHold`).
      return hold.contact !== undefined
        ? HumanMountedFrame.prepareContact(
            context.prop(hold.subject),
            hold.contact,
          )
        : HumanMountedFrame.preparePartnerHold(
            context.performer(hold.subject),
            hold.bone,
          );
    },
  );
  const reaches: Record<
    AutoMovieHumanSide,
    ReturnType<typeof HumanUnseatPose.prepareReach>
  > = {
    left: HumanUnseatPose.prepareReach("left"),
    right: HumanUnseatPose.prepareReach("right"),
  };
  function lay(
    plan: IAutoMovieMotionHumanActionPlan,
  ): IAutoMovieMotionHumanActionPlan {
    return trajectoryArmGoal({
      context,
      plan,
      side: sides[0]!,
      rest: rest(sides[0]!),
      span,
      ...(sides.length === 2
        ? { with: [{ side: sides[1]!, rest: rest(sides[1]!), span }] }
        : {}),
    });
  }
  // On a carrier the arms are laid in its frame, where the hold barely moves.
  return carrier === undefined
    ? lay(goals)
    : HumanMountedFrame.traced(goals, carrier, context.offset, lay);
}

/*
 * The law's context.
 */
type Context = IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanClasp>;
