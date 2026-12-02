import {
  AutoMovieEngineDefaultHumanoidRom,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionName,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanKiss,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanMeeting } from "../../authoring/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * A kiss while standing or seated: the lips brought to a partner's region (a
 * cheek, the forehead, the crown, the lips, the back of a hand) by a lean from
 * the hips and the spine and neck (`AutoMovieMotionHumanTrunk.head`, the mouth
 * on the region, read where the partner is), the head turned `TURN` degrees for
 * a cheek or the lips so the noses stay clear: to the right unless `side` says
 * otherwise (Guntürkün 2003 observed a two-to-one rightward bias, which
 * Sedgewick et al. 2019 did not find, so the side is a parameter). The mouth
 * goes over the free-space transport of its travel, stays `HOLD` and comes
 * back over the same transport. A region the lean, the spine and the neck
 * cannot bring the mouth to is refused by the head command.
 *
 * A shared hand kiss (`handRole`) is a meeting (`AutoMovieMotionHumanMeeting`,
 * kind `kissHand`): the presenter's hand comes to the meeting's frame, back up,
 * and the kisser's mouth to the same frame at the same second.
 *
 * Events: `contact` when the lips arrive, `part` when they leave.
 */
export namespace kiss {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionName = "kiss";

  /*
   * Cancel table.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
    AutoMovieMotionHumanCut.table({
      rows: [
        { target: "stand", window: "fromRelax", blend: "smooth" },
        { target: "touch", window: "fromRelax", blend: "smooth" },
        { target: "walk", window: "fromRelax", blend: "smooth" },
        { target: "flinch", window: "anytime", blend: "reflex" },
      ],
    });

  /*
   * The head's turn for a cheek or the lips, degrees (provisional).
   */
  export const TURN: number = 30;

  /*
   * The kiss's hold, seconds (provisional).
   */
  export const HOLD: number = 0.6;

  /*
   * The most the body leans to a side, degrees: with both feet planted a side
   * lean from the hips turns one hip into adduction and the other into
   * abduction by the lean, so it is the lesser of the hip's adduction and
   * abduction ranges (`AutoMovieEngineDefaultHumanoidRom`, the upper leg's
   * abduction). Read by the head rest and the embrace from behind.
   */
  export const ROLL: number = Math.min(
    -(AutoMovieEngineDefaultHumanoidRom.leftUpperLeg?.abduction?.min ?? 0),
    AutoMovieEngineDefaultHumanoidRom.leftUpperLeg?.abduction?.max ?? 0,
  );

  /*
   * The most the heels rise, degrees (provisional). Read by the embrace from
   * behind.
   */
  export const RAISE: number = 35;

  /*
   * The kiss law.
   */
  const LAW: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanKiss.IParams> =
    AutoMovieMotionHumanAuthoring.law({ name, interrupts, plan: act });

  /*
   * Plan a kiss.
   */
  export const plan: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanKiss.IParams>["plan"] =
    LAW.plan;
}

/*
 * The kiss's act.
 * Parameter context: The partner, the region, the role, the side and the hold.
 * Returns: The act.
 * As the head command refuses the region, or a hand kiss role names a region
 * other than the back of a hand.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKiss.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const p: IAutoMovieMotionHumanKiss.IParams = context.params;
  const hold: number = p.hold ?? kiss.HOLD;
  const turn: number = TURNED.includes(p.region)
    ? p.side === "left"
      ? kiss.TURN
      : -kiss.TURN
    : 0;
  if (p.handRole !== undefined) return shared(context, hold, turn);
  const target: IAutoMovieMotionFrameTarget = {
    type: "site",
    entity: p.partner,
    site: p.region,
  };
  const travel: number = AutoMovieEngineVector3.distance(
    AutoMovieMotionHumanFrame.at(context, { target: MOUTH, seconds: 0 })
      .position,
    AutoMovieMotionHumanFrame.at(context, { target, seconds: 0 }).position,
  );
  const phases: IAutoMovieMotionHumanPhases<KissInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "approach", length: { type: "transport", reach: travel }, event: false },
        { name: "contact", length: hold, still: true },
        { name: "part", length: { type: "transport", reach: travel } },
      ],
      names: { contact: "ready", part: "relax" },
      ...(p.manner === undefined ? {} : { manner: p.manner }),
    });
  const goal: IAutoMovieMotionHumanEffectorGoal = {
    effector: { type: "head", point: "mouth" },
    target,
    align: "contact",
  };
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    decisive: "contact",
    parts: [
      AutoMovieMotionHumanTrunk.head(context, {
        phases,
        goal,
        start: "start",
        time: "contact",
        holdEnd: "part",
        end: "end",
        lean: true,
        ...(turn === 0 ? {} : { turn }),
      }),
    ],
  };
}

/*
 * A shared hand kiss: the presenter's hand and the kisser's mouth meet on the
 * meeting's frame at its second.
 */
function shared(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKiss.IParams>,
  hold: number,
  turn: number,
): IAutoMovieMotionHumanAuthoring.IAct {
  const p: IAutoMovieMotionHumanKiss.IParams = context.params;
  const side: AutoMovieHumanSide | undefined =
    p.region === "handBackLeft"
      ? "left"
      : p.region === "handBackRight"
        ? "right"
        : undefined;
  if (side === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "region",
      value: p.region,
      feasible: {
        kind: "alternatives",
        values: ["handBackLeft", "handBackRight"],
      },
      reason: "a hand kiss role presents or kisses the named back of a hand",
      fix: "name the hand the participants share",
    });
  const kisses: boolean = p.handRole === "kisser";
  const meeting: IAutoMovieMotionHumanMeeting.IShared =
    AutoMovieMotionHumanMeeting.share(context, {
      kind: "kissHand",
      roles: [
        { name: "kisser", subject: kisses ? context.subject : p.partner, side },
        {
          name: "presenter",
          subject: kisses ? p.partner : context.subject,
          side,
        },
      ],
      hold,
    });
  const role: IAutoMovieMotionHumanKiss.HandRole = p.handRole!;
  const target: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: meeting.frames[role]!,
  };
  const phases: IAutoMovieMotionHumanPhases<KissInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "approach", length: meeting.time, fixed: true, event: false },
        {
          name: "contact",
          length: meeting.meeting.instants.relax - meeting.meeting.instants.stroke,
          still: true,
          fixed: true,
        },
        { name: "part", length: meeting.time, fixed: true },
      ],
      names: { contact: "ready", part: "relax" },
    });
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    decisive: "contact",
    parts: [
      kisses
        ? AutoMovieMotionHumanTrunk.head(context, {
            phases,
            goal: {
              effector: { type: "head", point: "mouth" },
              target,
              align: "contact",
            },
            start: "start",
            time: "contact",
            holdEnd: "part",
            end: "end",
            lean: true,
            ...(turn === 0 ? {} : { turn }),
          })
        : AutoMovieMotionHumanReach.arm(context, {
            phases,
            side,
            stages: [
              {
                type: "goal",
                goal: {
                  effector: { type: "hand", side, surface: "handBack" },
                  target,
                  align: "frame",
                },
                start: "contact",
                end: "part",
                touch: true,
              },
            ],
            back: "end",
            shape: "flat",
          }),
    ],
  };
}

/*
 * The mouth of the performer, the point that travels.
 */
const MOUTH: IAutoMovieMotionFrameTarget = { type: "site", site: "mouth" };

/*
 * The regions a kiss turns the head for, so the noses stay clear.
 */
const TURNED: readonly IAutoMovieMotionHumanKiss.IParams["region"][] = [
  "cheekLeft",
  "cheekRight",
  "mouth",
];

/*
 * The kiss's instants.
 */
type KissInstant = "start" | "approach" | "contact" | "part" | "end";
