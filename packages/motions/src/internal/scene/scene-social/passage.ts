import type { IAutoMovieMotionHumanScene } from "@automovie/interface";
import { AutoMovieMotionHumanChain } from "../../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../everyday/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanGait } from "../../../locomotion/AutoMovieMotionHumanGait";

import { through as through2 } from "./through";
import { heading } from "./heading";
import { HOLD } from "./HOLD";

/*
 * Small directed screen groups: who yields at a restricted passage, and how a
 * listener answers being addressed. The director prescribes the response and
 * the right of way (MovieGraphs' directed interactions, Vicol et al. 2018);
 * pedestrian steering studies only motivate the clearance and wait.
 */

/**
 * Two actors approach a restricted passage. The actor with priority walks
 * through it to its exit while the other walks to its yielding mark, faces
 * the passage, optionally nods the passer through, and waits; the yielder
 * resumes through the passage `wait` seconds after the passer reaches its
 * exit, so the two bodies never share the passage. Reversing `priority` on
 * the same set swaps the roles without changing either path.
 * Parameter passage: Both roles, the priority, the wait and the nod.
 * Returns: The first role's chain, then the second's, each starting at film
 * zero; append later actions to either.
 */
export function passage(
  passage: IAutoMovieMotionHumanScene.IPassage,
): readonly [AutoMovieMotionHumanChain, AutoMovieMotionHumanChain] {
  const passer: IAutoMovieMotionHumanScene.IPassageRole =
    passage.priority === "first" ? passage.first : passage.second;
  const yielder: IAutoMovieMotionHumanScene.IPassageRole =
    passage.priority === "first" ? passage.second : passage.first;
  const passing: string = `${passage.id}/${passer.subject}/pass`;
  const going: AutoMovieMotionHumanChain = AutoMovieMotionHumanChain.subject(
    passer.subject,
  ).play({
    name: "walk",
    template: AutoMovieMotionHumanGait.walk,
    params: through2(passer),
    anchor: passing,
  });

  const entry: IAutoMovieMotionHumanScene.IPassageRole["through"][number] =
    yielder.through[0] ?? yielder.exit;
  let waiting: AutoMovieMotionHumanChain = AutoMovieMotionHumanChain.subject(
    yielder.subject,
  ).play({
    name: "walk",
    template: AutoMovieMotionHumanGait.walk,
    params: {
      to: yielder.hold,
      face: heading(yielder.hold, entry),
      ...(yielder.pace === undefined ? {} : { pace: yielder.pace }),
    },
    anchor: `${passage.id}/${yielder.subject}/yield`,
  });
  if (passage.acknowledge === true)
    waiting = waiting.play({
      name: "gesture",
      template: AutoMovieMotionHumanEveryday.gesture,
      params: { kind: "nod" },
    });
  // The hold is cut where the synced resumption starts.
  const resumed: AutoMovieMotionHumanChain = waiting
    .play({
      name: "stand",
      template: AutoMovieMotionHumanEveryday.stand,
      params: { hold: HOLD, sway: 0 },
    })
    .play({
      name: "walk",
      template: AutoMovieMotionHumanGait.walk,
      params: through2(yielder),
      anchor: `${passage.id}/${yielder.subject}/pass`,
    })
    .sync({ of: passing, event: "end", offset: passage.delay ?? 0.3 });
  return passage.priority === "first" ? [going, resumed] : [resumed, going];
}
