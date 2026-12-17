import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanHighFive,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPhases,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanMeeting } from "../../primitives/human/authoring/group/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanFrame } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { readMotionHumanHeld } from "../compose/readMotionHumanHeld";
import { handShape } from "../hand/handShape";
import { humanHeldGrip } from "../held-prop/humanHeldGrip";
import { humanHeldHold } from "../held-prop/humanHeldHold";
import { HIGH_FIVE_KINDS } from "./HIGH_FIVE_KINDS";
import { humanHighFiveCuts } from "./humanHighFiveCuts";
import { prepareHumanHighFiveOpenPalmLeft } from "./prepareHumanHighFiveOpenPalmLeft";
import { prepareHumanHighFiveOpenPalmRight } from "./prepareHumanHighFiveOpenPalmRight";
import { prepareHumanHighFiveStrike } from "./prepareHumanHighFiveStrike";
import { withContactWarnings } from "./withContactWarnings";

/** Compose the shared meeting, the striking arm and any held prop. */
export function prepareHumanHighFive(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHighFive.IParams>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const params: IAutoMovieMotionHumanHighFive.IParams = context.params;
  const side: AutoMovieHumanSide = params.hand ?? "right";
  const kind: IAutoMovieMotionHumanHighFive.Kind = params.kind ?? "high";
  // Both roles name the same list: the earlier subject initiates.
  const leads: boolean = context.subject < params.partner;
  const role: "initiator" | "responder" = leads ? "initiator" : "responder";
  const result: ReturnType<typeof AutoMovieMotionHumanMeeting.share> =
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
      ...(params.at === undefined ? {} : { at: params.at }),
    });
  if (!result.success) return result;
  const shared: IAutoMovieMotionHumanMeeting.IShared = result.value;
  const frame: IAutoMovieRigidTransform = shared.frames[role]!;
  const target: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: frame,
  };
  // Only a hand that strikes takes the stretch along the normal: a low
  // five's initiator raises its held palm onto the contact from below.
  const upright: boolean = params.prop === undefined && kind === "high";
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
    approach: params.prop === undefined
      ? { x: 0, y: 1, z: 0 }
      : { x: 0, y: 0, z: 1 },
    track: "frozen",
    ...(clearance === undefined ? {} : { setback: clearance, retreat: clearance }),
  };
  const travel: ReturnType<ReturnType<typeof AutoMovieMotionHumanReach.prepareMeasure>> =
    AutoMovieMotionHumanReach.prepareMeasure(context, {
      limb: `${side}Arm`,
      side,
      target,
      effector: goal.effector,
    })(0);
  if (!travel.success) return withContactWarnings(travel, result);
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"approach" | "meet" | "rebound">> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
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
            reach: travel.value.travel,
          },
        },
      ],
    },
  );
  if (!clock.success) return withContactWarnings(clock, result, travel);
  const phases: IAutoMovieMotionHumanPhases<"start" | "approach" | "meet" | "rebound" | "end"> = clock.value;
  const prop: string | undefined = params.prop;
  const glass: ReturnType<typeof readMotionHumanHeld> | undefined =
    prop === undefined ? undefined : readMotionHumanHeld(context, side, prop);
  if (glass?.success === false)
    return withContactWarnings(glass, result, travel, clock);
  const held: IAutoMovieMotionHumanHeld.IHeld | undefined = glass?.value;
  // An upright open palm never carries a prop, so it takes no grip.
  if (upright)
    return withContactWarnings((side === "left"
      ? prepareHumanHighFiveOpenPalmLeft
      : prepareHumanHighFiveOpenPalmRight)(context, {
      interrupts: humanHighFiveCuts(),
      clocks: [phases],
      operands: [
        {
          type: "reachOpenPalmReturn",
          props: {
            side,
            frame: target.transform,
            setback: clearance!,
            time: "meet",
            holdEnd: "rebound",
          },
        },
      ],
    }), result, travel, clock, glass);
  return withContactWarnings(prepareHumanHighFiveStrike(context, {
    interrupts: humanHighFiveCuts(),
    clocks: [phases],
    operands: [
      {
        type: "reachArm",
        props: {
          side,
          // Both hands meet at one shared contact, so each meets it exactly.
          stages: [
            { type: "goal", goal, start: "meet", end: "rebound", touch: true },
          ],
          back: "end",
        },
      },
    ],
    // The tail is read after the reach, so the hand shape and grip follow it.
    get tails(): IAutoMovieMotionHumanAuthoring.IPartOutcome[][] {
      return [[
        // Reach uses the closed knuckle or flat palm at both contact keys.
        // Finish shaping on arrival and reopen only during withdrawal.
        ...(params.prop === undefined
          ? [
              handShape(context, {
                phases,
                side,
                shape: kind === "fist" ? "fist" : "flat",
                start: "meet",
                end: "rebound",
              }, "contact"),
            ]
          : []),
        // The hand that brings a held glass grips it through the whole act and
        // keeps it after, so the performance takes the hand over from the hold
        // instead of refusing a holding hand that moves.
        ...(held === undefined
          ? []
          : [
              prepareHumanPart({
                contacts: [humanHeldGrip(held)],
                holds: [humanHeldHold(context, held)],
              }),
            ]),
      ]];
    },
  }), result, travel, clock, glass);
}
