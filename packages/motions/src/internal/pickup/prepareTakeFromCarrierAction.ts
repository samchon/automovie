import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPickUp,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";

import { preparePickUpAction } from "./preparePickUpAction";

/** Keep the pickup grip available as soon as the carrier grasp closes. */
export function prepareTakeFromCarrierAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams>,
): IAutoMovieMotionHumanPrepared {
  return { ...preparePickUpAction(context), interrupts: CARRIER_PICKUP_CUTS };
}

const CARRIER_PICKUP_CUTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [
      {
        target: "stand",
        window: { start: 0, end: "gripClosed" },
        blend: "deliberate",
      },
      {
        target: "stand",
        window: { start: "gripClosed", end: 1 },
        blend: "deliberate",
        keep: ["grip"],
      },
      {
        target: "takeFromCarrier",
        window: { start: "gripClosed", end: 1 },
        blend: "deliberate",
        keep: ["grip"],
      },
      {
        target: "walk",
        window: { start: "lifted", end: 1 },
        blend: "deliberate",
        keep: ["grip"],
      },
    ],
  });
