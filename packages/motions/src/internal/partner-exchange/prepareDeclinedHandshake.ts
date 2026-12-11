import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDominance } from "../../authoring/AutoMovieMotionHumanDominance";
import { AutoMovieMotionHumanMeeting } from "../../authoring/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import type { AutoMovieMotionHumanExchange } from "../../handling/AutoMovieMotionHumanExchange";
import { HANDSHAKE_INTERRUPTS } from "./HANDSHAKE_INTERRUPTS";

/** Prepare an open palm offer or the matching stationary refusal. */
export function prepareDeclinedHandshake(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanExchange.IHandshakeParams>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, null> {
  const { partner, outcome }: AutoMovieMotionHumanExchange.IHandshakeParams = context.params;
  const offers: boolean = outcome === "offer";
  // Both roles use one hand: the named one, else the offerer's dominant hand.
  const side: AutoMovieHumanSide = AutoMovieMotionHumanDominance.hand(
    offers ? context : context.performer(partner),
    context.params.hand,
  );
  const result: ReturnType<typeof AutoMovieMotionHumanMeeting.share> =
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
  if (!result.success) return result;
  const meeting: IAutoMovieMotionHumanMeeting.IShared = result.value;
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
  return { ...result, value: AutoMovieMotionHumanAuthoring.prepare(context, {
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
    interrupts: HANDSHAKE_INTERRUPTS,
  }) };
}
