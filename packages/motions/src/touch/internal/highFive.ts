import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanHighFive,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanReach,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanMeeting } from "../../authoring/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";

/*
 * A high five, a low five, a fist bump or a toast between two partners: both
 * bring one hand, or the prop it holds, to one shared contact between them and
 * meet there at one shared second, then part.
 *
 * The contact, its facing, its second and its dwell are the meeting's
 * (`AutoMovieMotionHumanMeeting.share` on the kind's entry: `highFive` at the
 * crowns' band, `lowFive` at the waists', `fistBump` at the chests', `toast`
 * glass to glass at the chests'), so both partners read the same record
 * whichever plans first; the roles are taken in the subjects' order, the
 * earlier the initiator. Each hand is carried onto its contact frame by the
 * reach, arriving on it exactly at the meeting's second (a touch, so the two
 * hands meet each other rather than each landing anywhere within the contact's
 * region), stays the dwell and goes back over the free-space time of its
 * travel (`Reach.arm`); a striking hand's last stretch in and first stretch
 * out run straight along the contact's normal, half a hand's length each, so
 * the two hands never pass through each other (a low five's initiator holds
 * its palm up and only the responder strikes). The hand opens flat for a five
 * and closes for a fist bump. With `prop`, the prop's point (a glass's `lip`)
 * meets instead of the hand, and the hand keeps its prop. With `window`,
 * the contact falls at its `from` and parts at its `to`. With `at`, the hand
 * goes to that world point instead, as several pairs meet at one point in a
 * toast of four, keeping the pair's second and facing.
 *
 * Events: `meet` at the contact and `rebound` as the hands part; both partners
 * share `meet`.
 */
export const highFive: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanHighFive.IParams> =
  AutoMovieMotionHumanAuthoring.law({
    name: "highFive",
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [
        { target: "stand", window: "fromRelax", blend: "smooth" },
        { target: "touch", window: "fromRelax", blend: "smooth" },
        { target: "walk", window: "fromRelax", blend: "smooth" },
      ],
    }),
    plan: act,
  });

/*
 * Each variant's meeting kind.
 */
const KINDS: Readonly<
  Record<IAutoMovieMotionHumanHighFive.Kind, IAutoMovieMotionHumanMeeting.Kind>
> = { high: "highFive", low: "lowFive", fist: "fistBump" };

/*
 * The meeting's act: the reach to the shared contact, the dwell and the return,
 * over the body the performer entered with.
 * Parameter context: The partner, variant, hand, prop, window and point.
 * Returns: The act.
 * As the meeting refuses the roles or their reach.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHighFive.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const params: IAutoMovieMotionHumanHighFive.IParams = context.params;
  const side: AutoMovieHumanSide = params.hand ?? "right";
  const kind: IAutoMovieMotionHumanHighFive.Kind = params.kind ?? "high";
  // Both roles name the same list: the earlier subject initiates.
  const leads: boolean = context.subject < params.partner;
  const role: string = leads ? "initiator" : "responder";
  const share: IAutoMovieMotionHumanMeeting.IShare = {
    kind: params.prop === undefined ? KINDS[kind] : "toast",
    roles: [
      {
        name: "initiator",
        subject: leads ? context.subject : params.partner,
        side,
      },
      {
        name: "responder",
        subject: leads ? params.partner : context.subject,
        side,
      },
    ],
  };
  if (params.prop !== undefined) share.prop = params.prop;
  if (params.window?.from !== undefined) {
    share.at = params.window.from;
    if (params.window.to !== undefined)
      share.hold = params.window.to - params.window.from;
  }
  const shared: IAutoMovieMotionHumanMeeting.IShared =
    AutoMovieMotionHumanMeeting.share(context, share);
  const frame: IAutoMovieRigidTransform = shared.frames[role]!;
  const target: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform:
      params.at === undefined
        ? frame
        : { position: params.at, rotation: frame.rotation },
  };
  // The contact frame is the role's own surface frame, +Y its outward normal,
  // so the surface coincides with it. Two moving hands meeting face to face
  // come in and go out along that shared normal, each over half a hand's
  // length: they face each other, aligned, while a hand's length still
  // separates them, so neither curved trajectory passes through the other hand
  // (the straight approach and retreat of a grasp, MoveIt's pre-grasp
  // approach and post-grasp retreat; the length is provisional). Only a hand
  // that strikes takes the stretch. In a low five the initiator holds a palm
  // up at hip height and the responder slaps down onto it (the meeting's
  // `lowFive` source): the held palm rises onto the contact over its own
  // trajectory, from below the striking hand, and a stretch half a hand below a
  // contact at the hip lies past a standing arm's reach (45.2 mm on m1).
  const along: number = context.body.measure.hand / 2;
  const strikes: boolean =
    params.prop !== undefined || kind !== "low" || role === "responder";
  const goal: IAutoMovieMotionHumanEffectorGoal = {
    effector:
      params.prop === undefined
        ? { type: "hand", side, surface: kind === "fist" ? "fist" : "palm" }
        : { type: "held", prop: params.prop, site: params.point ?? "lip" },
    target,
    align: "frame",
    approach: { x: 0, y: 1, z: 0 },
    track: "frozen",
  };
  if (strikes) {
    goal.setback = along;
    goal.retreat = along;
  }
  const back: number = AutoMovieMotionHumanReach.measure(context, {
    limb: `${side}Arm`,
    side,
    target,
    seconds: 0,
    effector: goal.effector,
  }).travel;
  const dwell: number =
    shared.meeting.instants.relax - shared.meeting.instants.stroke;
  const phases: IAutoMovieMotionHumanPhases<HighFiveInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "approach", length: shared.at, fixed: true, event: false },
        { name: "meet", length: dwell, still: true, fixed: true },
        { name: "rebound", length: { type: "transport", reach: back } },
      ],
    });
  // Both hands meet at one shared contact, so each meets it exactly (a
  // touch): a hand left anywhere within its site's region, its endpoint
  // scattered by skill, may stop a region's width from the other hand
  // arriving at the same point from the other side.
  const arm: IAutoMovieMotionHumanReach.IArm<HighFiveInstant> = {
    phases,
    side,
    stages: [{ type: "goal", goal, at: "meet", until: "rebound", touch: true }],
    back: "end",
  };
  // A bare hand opens flat for a five and closes for a fist bump; a hand
  // holding a glass keeps its grip.
  if (params.prop === undefined) arm.shape = kind === "fist" ? "fist" : "flat";
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    decisive: "meet",
    parts: [AutoMovieMotionHumanReach.arm(context, arm)],
  };
}

/*
 * The meeting's instants.
 */
type HighFiveInstant = "start" | "approach" | "meet" | "rebound" | "end";
