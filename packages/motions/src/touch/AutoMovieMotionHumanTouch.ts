import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanHighFive,
  IAutoMovieMotionHumanKiss,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanTouch,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanMeeting } from "../authoring/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../authoring/AutoMovieMotionHumanReach";
import { kiss as kissing } from "./internal/kiss";
import { touch as contactTouch } from "./internal/touch";

/**
 * Touch action templates between partners. Each prepares its motion once as
 * data; its descriptor is its row in `AutoMovieMotionHumanTouchTable`.
 */
export namespace AutoMovieMotionHumanTouch {
  /**
   * Touch a named region or affordance with one or both hands. The approach,
   * stroke, hold and return follow the declared touch kind and effector.
   * A still fingertip touch to the performer's shoulder keeps the fingers
   * relaxed and brings the elbow forward.
   *
   * @param context The occurrence with its touch parameters.
   * @param repetition The fixed seconds per repetition for a measured touch row.
   * @returns The prepared touch, with its contact and release events.
   * @throws {AutoMovieMotionHumanRefusal} When the touch parameters or reach
   *   cannot be admitted.
   * @mechanics delegated
   */
  export function touch(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTouch.IParams>,
    repetition?: number,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanAuthoring.prepare(
      context,
      { ...contactTouch.prepareAct(context, repetition), family: "touch" },
    );
  }

  /**
   * Bring the lips to a partner's region, or share a presented-hand kiss.
   * @param context The performer, partner, region, hold and optional role.
   * @returns The prepared approach, contact and parting.
   * @throws {AutoMovieMotionHumanRefusal} For an unreachable region or invalid hand role.
   * @mechanics delegated
   */
  export function kiss(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKiss.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      ...kissing.prepareAct(context),
      family: "kiss",
    });
  }

  /**
   * Bring one hand, or the prop it holds, to one contact shared with a partner
   * at one shared second, then part.
   *
   * The contact, its facing, its second and its dwell are the meeting's
   * (`AutoMovieMotionHumanMeeting.share`), so both partners read one record
   * whichever prepares first; the earlier subject initiates. Each hand reaches
   * its contact frame exactly at the meeting's second, stays the dwell, and
   * goes back over its free-space travel time (`AutoMovieMotionHumanReach.arm`).
   * A striking hand's last stretch in and first stretch out run along the
   * contact's normal, half a hand's length each (MoveIt's pre-grasp approach
   * and post-grasp retreat; the length is provisional), so the two hands never
   * pass through each other.
   *
   * Cases, by parameter:
   *
   * - `kind: "high"` (default): a high five at the crowns' band, palms flat.
   * - `kind: "low"`: a low five at the waists'; the initiator holds its palm up
   *   and only the responder strikes.
   * - `kind: "fist"`: a fist bump at the chests', hands closed.
   * - `prop`: a toast, the prop's `point` (a glass's `lip` when absent)
   *   meeting glass to glass at the chests', the grip kept.
   * - `window`: the contact falls at its `from` and parts at its `to`.
   * - `at`: the hand goes to that world point, as pairs meet at one point in a
   *   toast of four, keeping the pair's second and facing.
   *
   * Events: `meet` at the contact, shared by both partners, and `rebound` as
   * the hands part.
   *
   * @param context The occurrence, with the partner, variant, hand, prop,
   *   window and point bound.
   * @returns The prepared meeting.
   * @throws {AutoMovieMotionHumanRefusal} As the meeting refuses the roles or
   *   their reach.
   * @mechanics delegated
   */
  export function highFive(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHighFive.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const params: IAutoMovieMotionHumanHighFive.IParams = context.params;
    const side: AutoMovieHumanSide = params.hand ?? "right";
    const kind: IAutoMovieMotionHumanHighFive.Kind = params.kind ?? "high";
    // Both roles name the same list: the earlier subject initiates.
    const leads: boolean = context.subject < params.partner;
    const role: "initiator" | "responder" = leads ? "initiator" : "responder";
    const shared: IAutoMovieMotionHumanMeeting.IShared =
      AutoMovieMotionHumanMeeting.share(context, {
        kind: params.prop === undefined ? HIGH_FIVE_KINDS[kind] : "toast",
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
        ...(params.prop === undefined ? {} : { prop: params.prop }),
        ...(params.window === undefined ? {} : { window: params.window }),
      });
    const frame: IAutoMovieRigidTransform = shared.frames[role]!;
    const target: IAutoMovieMotionFrameTarget = {
      type: "world",
      transform:
        params.at === undefined
          ? frame
          : { position: params.at, rotation: frame.rotation },
    };
    // Only a hand that strikes takes the stretch along the normal: a low
    // five's initiator raises its held palm onto the contact from below.
    const strikes: boolean =
      params.prop !== undefined || kind !== "low" || role === "responder";
    const clearance: number | undefined = strikes
      ? AutoMovieMotionHumanFrame.distance(context, "hand", 0.5)
      : undefined;
    const goal: IAutoMovieMotionHumanEffectorGoal = {
      effector:
        params.prop === undefined
          ? { type: "hand", side, surface: kind === "fist" ? "fist" : "palm" }
          : { type: "held", prop: params.prop, site: params.point ?? "lip" },
      target,
      align: "frame",
      approach: { x: 0, y: 1, z: 0 },
      track: "frozen",
      ...(clearance === undefined ? {} : { setback: clearance, retreat: clearance }),
    };
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "approach" | "meet" | "rebound" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "approach", length: shared.time, fixed: true, event: false },
        {
          name: "meet",
          length: AutoMovieMotionHumanMeeting.dwell(shared),
          still: true,
          fixed: true,
        },
        {
          name: "rebound",
          length: {
            type: "transport",
            reach: AutoMovieMotionHumanReach.prepareMeasure(context, {
              limb: `${side}Arm`,
              side,
              target,
              effector: goal.effector,
            })(0).travel,
          },
        },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      family: "highFive",
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [
          { target: "stand", window: "fromRelax", blend: "smooth" },
          { target: "touch", window: "fromRelax", blend: "smooth" },
          { target: "walk", window: "fromRelax", blend: "smooth" },
        ],
      }),
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      decisive: "meet",
      parts: [
        AutoMovieMotionHumanReach.arm(context, {
          phases,
          side,
          // Both hands meet at one shared contact, so each meets it exactly.
          stages: [
            { type: "goal", goal, start: "meet", end: "rebound", touch: true },
          ],
          back: "end",
          // A bare hand opens flat for a five and closes for a fist bump; a
          // hand holding a glass keeps its grip.
          ...(params.prop === undefined
            ? { shape: kind === "fist" ? ("fist" as const) : ("flat" as const) }
            : {}),
        }),
      ],
    });
  }
}

/*
 * Each high five variant's meeting kind.
 */
const HIGH_FIVE_KINDS: Readonly<
  Record<IAutoMovieMotionHumanHighFive.Kind, IAutoMovieMotionHumanMeeting.IShareOrdinary["kind"]>
> = { high: "highFive", low: "lowFive", fist: "fistBump" };
