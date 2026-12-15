import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMeeting,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { AutoMovieMotionHumanMeeting } from "../../primitives/human/authoring/group/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import type { AutoMovieMotionHumanExchange } from "../../templates/interaction/handling/AutoMovieMotionHumanExchange";
import { readHumanPerformerBinding } from "../human-performance-reading/readHumanPerformerBinding";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { HANDSHAKE_INTERRUPTS } from "./HANDSHAKE_INTERRUPTS";

/** Prepare an open palm offer or the matching stationary refusal. */
export function prepareDeclinedHandshake(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanExchange.IHandshakeParams>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { partner, outcome }: AutoMovieMotionHumanExchange.IHandshakeParams = context.params;
  const offers: boolean = outcome === "offer";
  // Both roles use one hand: the named one, else the offerer's dominant hand.
  const offerer: ReturnType<typeof readHumanPerformerBinding> | undefined =
    offers ? undefined : readHumanPerformerBinding(context, partner);
  if (offerer?.success === false) return offerer;
  const side: AutoMovieHumanSide = AutoMovieMotionHumanDominance.hand(
    offerer?.value ?? context,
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
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"approach" | "ready" | "relax">> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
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
  if (!clock.success) return withContactWarnings(clock, result);
  const phases: typeof clock.value = clock.value;
  const offered: ReturnType<typeof AutoMovieMotionHumanReach.openPalmReturn> | undefined = offers
    ? AutoMovieMotionHumanReach.openPalmReturn(context, {
        side,
        phases,
        time: "ready",
        holdEnd: "relax",
        frame: meeting.frames.initiator!,
      })
    : undefined;
  // The offering arm takes over its entry bearings when it has tracks to play.
  const prepared: ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> = AutoMovieMotionHumanAuthoring.prepareResult(
    context,
    {
      family: "handshake",
      phases,
      base: AutoMovieMotionHumanBase.entered(context, {
        phases,
        ...(offered !== undefined && offered.value !== null ? { releaseArm: side } : {}),
      }),
      parts: offered === undefined ? [] : [offered],
      interrupts: HANDSHAKE_INTERRUPTS,
    },
  );
  return withContactWarnings(prepared, result, clock);
}
