import type {
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionHumanScene,
  IAutoMovieMotionHumanWalkParams,
} from "@automovie/interface";

import type { AutoMovieMotionHumanChainCore } from "../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanGait } from "../../templates/locomotion/walking/AutoMovieMotionHumanGait";

/**
 * A cued or voluntary look-back answered by one explicit body choice.
 *
 *   The order follows whole-body turns, where the eyes and head lead the
 *   trunk and the feet (Hollands, Ziavra and Bronstein 2004, Exp Brain Res
 *   154:261), and walking turns, where the gaze anticipates the new heading
 *   (Imai et al. 2001, Exp Brain Res 136:1). Onset, turn and hold stay
 *   separate: the cue's reaction time delays the gaze, the turning gait sets
 *   the feet, and `hold` gives the look its duration.
 *
 *   - `glance`: the travel keeps its route and footwork; a head-only look
 *     rides it as an overlay, so a held prop and the gait are untouched.
 *   - `planted`: both feet stay where they stand; the trunk may join.
 *   - `stepTurn`: the feet turn in place to `face` under a head-only look,
 *     then the gaze settles from the new heading.
 *
 *   A rear target the chosen choice cannot reach is refused by the look and
 *   walk laws themselves; the author's fallback is the other explicit
 *   choice.
 *
 * @param chain The actor's chain.
 * @param look The target, cue, hold and body choice.
 * @param trigger The film cue that starts the first playing, if supplied.
 * @returns The chain with the look-back appended; append the next action.
 */
export function sceneLookBack<Chain extends AutoMovieMotionHumanChainCore>(
  chain: Chain,
  look: IAutoMovieMotionHumanScene.ILookBack,
  trigger?: IAutoMovieMotionHumanScene.ICue,
): Chain {
  const gaze: IAutoMovieMotionHumanLook.IParams = {
    target: look.target,
    ...(look.cue === undefined ? {} : { cue: look.cue }),
    ...(look.hold === undefined ? {} : { duration: look.hold }),
  };
  function lead(overlay: Chain): AutoMovieMotionHumanChainCore {
    return overlay.play({
      name: "look",
      template: AutoMovieMotionHumanEveryday.look,
      params: { ...gaze, recruit: "head" },
    });
  }
  function timed(action: Chain): Chain {
    return trigger === undefined ? action : action.sync(trigger);
  }
  switch (look.type) {
    case "planted":
      return timed(
        chain.play({
          name: "look",
          template: AutoMovieMotionHumanEveryday.look,
          params: { ...gaze, recruit: look.recruit ?? "auto" },
        }),
      );
    case "glance":
      return timed(
        (look.travel.kind === "walk"
          ? chain.play({
              name: "walk",
              template: AutoMovieMotionHumanGait.walk,
              params: look.travel.params,
            })
          : chain.play({
              name: "run",
              template: AutoMovieMotionHumanGait.run,
              params: look.travel.params,
            })
        ).over(lead),
      );
    case "stepTurn": {
      const turn: IAutoMovieMotionHumanWalkParams = {
        to: look.at,
        face: look.face,
        ...(look.pace === undefined ? {} : { pace: look.pace }),
      };
      // The settling look is willed: the target now lies ahead.
      return timed(
        chain
          .play({
            name: "walk",
            template: AutoMovieMotionHumanGait.walk,
            params: turn,
          })
          .over(lead),
      ).play({
        name: "look",
        template: AutoMovieMotionHumanEveryday.look,
        params: {
          target: look.target,
          recruit: "auto",
          ...(look.hold === undefined ? {} : { duration: look.hold }),
        },
      });
    }
  }
}
