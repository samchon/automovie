import type {
  AutoMovieHumanSide,
  IAutoMovieComposition,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPutDown,
  IAutoMovieMotionHumanScene,
  IAutoMovieMotionTarget,
  IAutoMovieResult,
} from "@automovie/interface";

import { sceneCanine } from "../../internal/scene/sceneCanine";
import { sceneLookBack } from "../../internal/scene/sceneLookBack";
import { sceneMountedPropDisplay } from "../../internal/scene/sceneMountedPropDisplay";
import { scenePropCueResponse } from "../../internal/scene/scenePropCueResponse";
import { sceneResponseLook } from "../../internal/scene/sceneResponseLook";
import { sceneResponseStill } from "../../internal/scene/sceneResponseStill";
import type { AutoMovieMotionHumanChainCore } from "../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanEveryday } from "../everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanGait } from "../locomotion/walking/AutoMovieMotionHumanGait";

/** Stock scene recipes that append an authored beat to a performer's chain. */
export namespace AutoMovieMotionHumanScene {
  /**
   * Display an inert prop over a seated ride. Optionally mount first or give a
   * film cue for the display's `accent`. The display uses one arm while the
   * carrier owns the seat, legs and any held site on the other side.
   *
   * @param chain The actor's chain, with the prop in the display hand.
   * @param props The mount, ride, display and optional film cue.
   * @param anchor The display's anchor for later reactions.
   * @returns The chain ending at the ride or a finding when both acts claim the display hand.
   */
  export function mountedPropDisplay<Chain extends AutoMovieMotionHumanChainCore>(
    chain: Chain,
    props: IAutoMovieMotionHumanScene.IMountedPropDisplay,
    anchor?: string,
  ): IAutoMovieResult<Chain, IAutoMovieMotionError, null> {
    return sceneMountedPropDisplay(chain, props, anchor);
  }

  /**
   * Place an independent fall, exit or brief reaction on an inert prop's
   * display accent. Both actors use their own marks and supports.
   *
   * @param displaying The actor with the held prop.
   * @param responding The second actor's chain.
   * @param props The prop cue, anchor and the second actor's authored response.
   * @returns The two chains joined at the display event or a finding when one actor takes both roles.
   */
  export function propCueResponse(
    displaying: AutoMovieMotionHumanChainCore,
    responding: AutoMovieMotionHumanChainCore,
    props: IAutoMovieMotionHumanScene.IPropCueResponse,
  ): IAutoMovieResult<IAutoMovieComposition, IAutoMovieMotionError, null> {
    return scenePropCueResponse(displaying, responding, props);
  }

  /**
   * Look back while travelling, from planted feet or during a step turn.
   *
   * The travel glance uses the gait's head channel. The step turn appends a
   * second look from the new heading. The optional hold is passed as the
   * look's duration.
   *
   * @param chain The performer's chain.
   * @param look The target, stimulus and body choice.
   * @param trigger The played action cue or authored track that starts the
   *   look and any simultaneous travel. The chain's cursor when absent.
   * @returns The chain with the chosen look and any travel appended.
   */
  export function lookBack<Chain extends AutoMovieMotionHumanChainCore>(
    chain: Chain,
    look: IAutoMovieMotionHumanScene.ILookBack,
    trigger?: IAutoMovieMotionHumanScene.ICue,
  ): Chain {
    return sceneLookBack(chain, look, trigger);
  }

  /**
   * Take a mug, optionally walk with it, and set it down.
   *
   * The deposit supplies its grasp demand to the pickup. Once placed, the
   * mug rests at the world mark or is mounted on the named receptacle site.
   * The hand finishes opening at `release`.
   *
   * @param chain The performer's chain with the carrying hand available.
   * @param clear The mug's grip site, optional walk and deposit.
   * @param anchor The deposit's anchor for cues such as `placed` and `release`.
   * @returns The chain ending after the hand has released the mug.
   */
  export function clearMug<Chain extends AutoMovieMotionHumanChainCore>(
    chain: Chain,
    clear: IAutoMovieMotionHumanScene.IClearMug,
    anchor?: string,
  ): Chain {
    const hand: AutoMovieHumanSide = clear.hand ?? "right";
    const taken: Chain = chain.play({
      name: "pickUp",
      template: AutoMovieMotionHumanHandling.pickUp,
      params: { prop: clear.mug, handle: clear.handle, hand },
    });
    const carried: Chain =
      clear.walk === undefined
        ? taken
        : taken.play({
            name: "walk",
            template: AutoMovieMotionHumanGait.walk,
            params: clear.walk,
          });
    const deposit: IAutoMovieMotionHumanPutDown.IParams =
      clear.deposit.type === "receptacle"
        ? { type: "socket", prop: clear.mug, hand, onto: clear.deposit.onto }
        : { type: "world", prop: clear.mug, hand, to: clear.deposit.to };
    return carried.play({
      ...AutoMovieMotionHumanHandling.putDownPlaying(deposit),
      ...(anchor === undefined ? {} : { anchor }),
    });
  }

  /**
   * Give a standing listener a look, a look followed by a nod, or stillness.
   *
   * The response window starts at the played action event or authored cue
   * track, plus the requested offset. In a look or nod response, the look
   * supplies the listener's single reaction delay. Stillness holds the
   * standing pose without asking for a gaze or gesture.
   *
   * @param chain The listener's chain.
   * @param address The speaker, cue and authored response.
   * @param anchor The synced action's name for later cues.
   * @returns The chain ending after the chosen response.
   * @mechanics delegated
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

  /**
   * Approach a dog's named site on a cue and optionally pat it on arrival.
   *
   * The approach aims at the site as it is when the cue plays. The pat reads
   * the site when it starts and requires the requested hand and reachable
   * contact. Stage the dog's travel and response separately on the same clock.
   *
   * @param chain The human partner's chain.
   * @param partner The dog, cue, site and optional touch.
   * @returns The chain ending at the approach or pat.
   */
  export function dogPartner<Chain extends AutoMovieMotionHumanChainCore>(
    chain: Chain,
    partner: IAutoMovieMotionHumanScene.IDogPartner,
  ): Chain {
    return sceneCanine(chain, partner);
  }
}
