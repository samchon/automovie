import type {
  IAutoMovieMotionHumanScene,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { sceneResponseLook } from "../sceneResponseLook";
import { sceneResponseStill } from "../sceneResponseStill";

/**
 * A listener's cue-locked answer to a speaker: a head-only look, a look and
 * nod, or deliberate stillness. The window starts at the cue. The look
 * supplies the listener's reaction delay. A nod follows the completed look.
 * Parameter chain: The listener's chain.
 * Parameter address: The speaker, cue and response.
 * Parameter anchor: A name for the synced action when one is wanted.
 * Returns: The chain with the answer appended.
 */
export function respond<Chain extends AutoMovieMotionHumanChainCore>(
  chain: Chain,
  address: IAutoMovieMotionHumanScene.IAddress,
  anchor?: string,
): Chain {
  if (address.response.type === "still")
    return chain
      .play({
        name: "stand",
        template: sceneResponseStill,
        params: { hold: address.response.hold },
        ...(anchor === undefined ? {} : { anchor }),
      })
      .sync(address.cue);

  const speaker: IAutoMovieMotionTarget = {
    kind: "person",
    subject: address.speaker,
    region: "face",
  };
  const looking: Chain = chain
    .play({
      name: "look",
      template: sceneResponseLook,
      params: { target: speaker },
      reads: [address.speaker],
      ...(anchor === undefined ? {} : { anchor }),
    })
    .sync(address.cue);
  return address.response.type === "look"
    ? looking
    : looking.play({
        name: "gesture",
        template: AutoMovieMotionHumanEveryday.gesture,
        params: { kind: "nod" },
      });
}
