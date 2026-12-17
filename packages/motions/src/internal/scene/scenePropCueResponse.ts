import type {
  IAutoMovieComposition,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanScene,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanGroup } from "../../primitives/human/authoring/group/AutoMovieMotionHumanGroup";
import type { AutoMovieMotionHumanChainCore } from "../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanStageFight } from "../../templates/activity/striking/AutoMovieMotionHumanStageFight";
import { AutoMovieMotionHumanReaction } from "../../templates/expression/reaction/AutoMovieMotionHumanReaction";
import { AutoMovieMotionHumanGait } from "../../templates/locomotion/walking/AutoMovieMotionHumanGait";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";

/** Synchronize an independent action to a visual cue from another actor. */
export function scenePropCueResponse(
  displaying: AutoMovieMotionHumanChainCore,
  responding: AutoMovieMotionHumanChainCore,
  props: IAutoMovieMotionHumanScene.IPropCueResponse,
): IAutoMovieResult<IAutoMovieComposition, IAutoMovieMotionError, null> {
  if (displaying.subject === responding.subject)
    return refuseHumanMotion({
      performer: responding.subject,
      kind: "participant",
      axis: "responding",
      value: responding.subject,
      reason: "the prop display and the response use distinct actors",
      fix: "place the response on a second actor's chain",
    });
  const value: IAutoMovieComposition = {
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
  return { success: true, value };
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
