import type {
  IAutoMovieComposition,
  IAutoMovieMotionHumanScene,
} from "@automovie/interface";

import { AutoMovieMotionHumanGroup } from "../../authoring/AutoMovieMotionHumanGroup";
import type { AutoMovieMotionHumanChainCore } from "../../chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanGait } from "../../locomotion/AutoMovieMotionHumanGait";
import { AutoMovieMotionHumanReaction } from "../../reaction/AutoMovieMotionHumanReaction";
import { AutoMovieMotionHumanStageFight } from "../../striking/AutoMovieMotionHumanStageFight";

/** Synchronize an independent action to a visual cue from another actor. */
export function scenePropCueResponse(
  displaying: AutoMovieMotionHumanChainCore,
  responding: AutoMovieMotionHumanChainCore,
  props: IAutoMovieMotionHumanScene.IPropCueResponse,
): IAutoMovieComposition {
  if (displaying.subject === responding.subject)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "responding",
      value: responding.subject,
      reason: "the prop display and the response use distinct actors",
      fix: "place the response on a second actor's chain",
    });
  return {
    type: "parallel",
    parts: [
      displaying.play({
        name: "propCue",
        template: AutoMovieMotionHumanStageFight.propCue,
        params: props.display,
        anchor: props.anchor,
      }).node,
      playResponse(responding, props.response)
        .sync({ of: props.anchor, event: "accent" }).node,
    ],
  };
}

/** Choose the action each independently authored response needs. */
function playResponse(
  chain: AutoMovieMotionHumanChainCore,
  response: IAutoMovieMotionHumanScene.PropCueResponse,
): AutoMovieMotionHumanChainCore {
  switch (response.type) {
    case "fall":
      return chain.play({
        name: "knockdown",
        template: AutoMovieMotionHumanReaction.knockdown,
        params: response.hold === undefined ? {} : { hold: response.hold },
      });
    case "exit":
      return chain.play({
        name: "walk",
        template: AutoMovieMotionHumanGait.walk,
        params: response.walk,
      });
    case "react":
      return chain.play({
        name: "reactToCue",
        template: AutoMovieMotionHumanGroup.reactToCue,
        params: response.reaction,
      });
  }
}
