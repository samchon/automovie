import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import type { AutoMovieMotionHumanExchange } from "../../handling/AutoMovieMotionHumanExchange";

import { RECEIVE_INTERRUPTS } from "./RECEIVE_INTERRUPTS";
import { prepareRetainedOfferMeeting } from "./prepareRetainedOfferMeeting";
import { prepareRetainedOfferPhases } from "./prepareRetainedOfferPhases";

/** Prepare the empty receiving hand on the retained offer's shared clock. */
export function prepareRetainedReceive(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanExchange.IReceiveParams>,
): IAutoMovieMotionHumanPrepared {
  const { prop, partner, handle, outcome }: AutoMovieMotionHumanExchange.IReceiveParams = context.params;
  const side: AutoMovieHumanSide = context.params.hand ?? "right";
  const meeting: IAutoMovieMotionHumanMeeting.IShared = prepareRetainedOfferMeeting(
    context,
    prop,
    handle,
    {
      name: "giver",
      subject: partner,
      side: context.params.giverHand ?? "right",
    },
    { name: "receiver", subject: context.subject, side },
  );
  const phases = prepareRetainedOfferPhases(
    context,
    meeting,
    outcome,
    outcome === "withdraw" ? { contact: "stopped" } : {},
  );
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    family: "receive",
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanCustody.receive(context, {
        phases,
        prop,
        site: handle,
        side,
        meeting,
        outcome,
      }),
    ],
    interrupts: RECEIVE_INTERRUPTS,
  });
}
