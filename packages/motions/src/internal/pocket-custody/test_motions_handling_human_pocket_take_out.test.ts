import type {
  IAutoMovieComposition,
  IAutoMovieIntent,
  IAutoMovieMotionHumanPlaying,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanHandling,
} from "@automovie/motions";
import { assert } from "../../../../../test/src/support/unit";

import { appendTakeFromPocket } from "./appendTakeFromPocket";

export function test_motions_handling_human_pocket_take_out(): void {
  function last(node: IAutoMovieComposition): IAutoMovieIntent {
    if (node.type === "intent") return node.intent;
    if (node.type === "sequence" || node.type === "parallel")
      return last(node.parts[node.parts.length - 1]!);
    throw new Error("An anchored node carries no intent of its own");
  }
  const intent: IAutoMovieIntent = last(
    appendTakeFromPocket(
      AutoMovieMotionHumanChain.subject("a"),
      "phone",
      "grip",
      "right",
    ).node,
  );
  const playing: IAutoMovieMotionHumanPlaying =
    intent.parameters!.playing as IAutoMovieMotionHumanPlaying;
  assert.deepEqual(
    [intent.capability, playing.template, playing.params],
    [
    "pickUp",
    AutoMovieMotionHumanHandling.pickUp,
    { prop: "phone", handle: "grip", hand: "right", lift: 0 },
],
    "the pickup",
  );
}
