import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import type { AutoMovieMotionHumanExchange } from "../../handling/AutoMovieMotionHumanExchange";

import { prepareRetainedOfferMeeting } from "./prepareRetainedOfferMeeting";
import { prepareRetainedOfferPhases } from "./prepareRetainedOfferPhases";

/** Keep the offering hand in custody while both roles share the meeting clock. */
export function prepareRetainedHandover(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanExchange.IHandOverParams>,
): IAutoMovieMotionHumanPrepared {
  const { prop, to, handle, outcome }: AutoMovieMotionHumanExchange.IHandOverParams = context.params;
  const side: AutoMovieHumanSide = context.params.hand ?? "right";
  const meeting: IAutoMovieMotionHumanMeeting.IShared = prepareRetainedOfferMeeting(
    context,
    prop,
    handle,
    { name: "giver", subject: context.subject, side },
    {
      name: "receiver",
      subject: to,
      side: context.params.receiverHand ?? "right",
    },
  );
  const phases = prepareRetainedOfferPhases(context, meeting, outcome, {
    contact: "offered",
    release: "offerEnd",
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    family: "handOver",
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanCustody.give(context, {
        phases,
        prop,
        side,
        meeting,
        outcome,
      }),
    ],
    decisive: "offered",
    interrupts: RETAINED_OFFER_CUTS,
  });
}

/** Stand or walk with the same occupied hand after the offer ends. */
const RETAINED_OFFER_CUTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [
      {
        target: "stand",
        window: { start: "offerEnd", end: 1 },
        blend: "deliberate",
        keep: ["grip"],
      },
      {
        target: "walk",
        window: { start: "offerEnd", end: 1 },
        blend: "deliberate",
        keep: ["grip"],
      },
    ],
  });
