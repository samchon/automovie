import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanChainCore,
  IAutoMovieMotionHumanScene,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieMotionTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanEveryday } from "../../everyday/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanGait } from "../../locomotion/AutoMovieMotionHumanGait";

/*
 * Small directed screen groups: who yields at a restricted passage, and how a
 * listener answers being addressed. The director prescribes the response and
 * the right of way (MovieGraphs' directed interactions, Vicol et al. 2018);
 * pedestrian steering studies only motivate the clearance and wait.
 */
export namespace sceneSocial {
  /*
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
      params: through(passer),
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
        params: through(yielder),
        anchor: `${passage.id}/${yielder.subject}/pass`,
      })
      .sync({ of: passing, event: "end", offset: passage.delay ?? 0.3 });
    return passage.priority === "first" ? [going, resumed] : [resumed, going];
  }

  /*
   * A listener's cue-locked answer to a speaker: a head-only look, a look and
   * nod, or deliberate stillness. The answer starts at the cue after the
   * listener's own drawn reaction time, so a cue-locked response and a
   * no-response stillness stay distinguishable on one film clock. A look keeps
   * the listener's holds and supports; a later answer to another speaker
   * changes the addressee without resetting them.
   * Parameter chain: The listener's chain.
   * Parameter address: The speaker, cue and response.
   * Returns: The chain with the answer appended.
   */
  export function respond<Chain extends AutoMovieMotionHumanChainCore>(
    chain: Chain,
    address: IAutoMovieMotionHumanScene.IAddress,
  ): Chain {
    const sync: IAutoMovieMotionHumanChainCore.ISync = {
      of: address.cue.of,
      ...(address.cue.event === undefined ? {} : { event: address.cue.event }),
      ...(address.cue.offset === undefined
        ? {}
        : { offset: address.cue.offset }),
      latency: "reaction",
    };
    const speaker: IAutoMovieMotionTarget = {
      kind: "person",
      subject: address.speaker,
      region: "face",
    };
    switch (address.response.type) {
      case "still":
        return chain
          .play({
            name: "stand",
            template: AutoMovieMotionHumanEveryday.stand,
            params: { hold: address.response.hold, sway: 0 },
          })
          .sync(sync);
      case "look":
        return chain
          .play({
            name: "look",
            template: AutoMovieMotionHumanEveryday.look,
            params: { target: speaker, cue: "signal", recruit: "head" },
          })
          .sync(sync);
      case "acknowledge":
        return chain
          .play({
            name: "look",
            template: AutoMovieMotionHumanEveryday.look,
            params: { target: speaker, cue: "signal", recruit: "head" },
          })
          .sync(sync)
          .play({
            name: "gesture",
            template: AutoMovieMotionHumanEveryday.gesture,
            params: { kind: "nod" },
          });
    }
  }
}

// The longest a yielder waits for the passer; the synced resumption cuts it.
const HOLD: number = 60;

function through(
  role: IAutoMovieMotionHumanScene.IPassageRole,
): IAutoMovieMotionHumanWalkParams {
  return {
    to: role.exit,
    via: [...role.through],
    ...(role.pace === undefined ? {} : { pace: role.pace }),
  };
}

// The heading, degrees about +Y, from one floor point toward another: the
// heading of the turn that carries the body's forward onto that direction.
function heading(
  from: IAutoMovieMotionHumanScene.IPassageRole["hold"],
  to: IAutoMovieMotionHumanScene.IPassageRole["hold"],
): number {
  return AutoMovieMotionHumanFrame.heading(
    AutoMovieEngineMath.rotationBetween(
      FORWARD,
      AutoMovieEngineVector3.subtract(to, from),
    ),
  );
}

// The body's forward at heading 0.
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
