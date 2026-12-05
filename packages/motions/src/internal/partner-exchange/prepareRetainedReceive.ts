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
    interrupts: EMPTY_HAND_CUTS,
  });
}

/** Leave the receiving role when its hand is back. */
const EMPTY_HAND_CUTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "stand", window: { start: 1, end: 1 }, blend: "deliberate" },
      { target: "walk", window: { start: 1, end: 1 }, blend: "deliberate" },
    ],
  });
