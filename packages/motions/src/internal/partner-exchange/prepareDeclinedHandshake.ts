import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanMeeting } from "../../authoring/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import type { AutoMovieMotionHumanExchange } from "../../handling/AutoMovieMotionHumanExchange";

/** Prepare an open palm offer or the matching stationary decline. */
export function prepareDeclinedHandshake(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanExchange.IHandshakeParams>,
): IAutoMovieMotionHumanPrepared {
  const { partner, outcome }: AutoMovieMotionHumanExchange.IHandshakeParams = context.params;
  const side: AutoMovieHumanSide = context.params.hand ?? "right";
  const offers: boolean = outcome === "offer";
  const meeting: IAutoMovieMotionHumanMeeting.IShared =
    AutoMovieMotionHumanMeeting.share(context, {
      kind: "handshake",
      roles: [
        {
          name: "initiator",
          subject: offers ? context.subject : partner,
          side,
        },
        {
          name: "responder",
          subject: offers ? partner : context.subject,
          side,
        },
      ],
    });
  const phases: IAutoMovieMotionHumanPhases<"start" | "approach" | "ready" | "relax" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "approach", length: meeting.time, fixed: true, event: false },
        {
          name: "ready",
          length: AutoMovieMotionHumanMeeting.dwell(meeting),
          fixed: true,
        },
        { name: "relax", length: meeting.time, fixed: true },
      ],
    });
  // Joint tracks take over the offering arm. Release its entry bearings.
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    family: "handshake",
    phases,
    base: AutoMovieMotionHumanBase.entered(context, {
      phases,
      ...(offers ? { releaseArm: side } : {}),
    }),
    parts: offers
      ? [
          AutoMovieMotionHumanReach.openPalmReturn(context, {
            side,
            phases,
            time: "ready",
            holdEnd: "relax",
            frame: meeting.frames.initiator!,
          }),
        ]
      : [],
    interrupts: HANDSHAKE_CUTS,
  });
}

/** Withdraw an open offer early, or leave once the return starts. */
const HANDSHAKE_CUTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [
      {
        target: "stand",
        window: { start: 0, end: "ready" },
        blend: "deliberate",
      },
      {
        target: "stand",
        window: { start: "relax", end: 1 },
        blend: "deliberate",
      },
      {
        target: "walk",
        window: { start: "relax", end: 1 },
        blend: "deliberate",
      },
    ],
  });
