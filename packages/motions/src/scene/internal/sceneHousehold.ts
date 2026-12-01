import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPutDown,
  IAutoMovieMotionHumanScene,
} from "@automovie/interface";

import type { AutoMovieMotionHumanChainCore } from "../../chain/AutoMovieMotionHumanChainCore";

/*
 * Household activity templates over the shipped seat, operate, typing,
 * handling and wipe laws, after the concurrent body, hand and object phases
 * of ParaHome (Kim et al. 2025, figure 1) and BEHAVIOR-1K's desk and coffee
 * clearing tasks. Each keeps its hand, its articulated part and its retained
 * object state explicit, and ends where a following action can start.
 */
export namespace sceneHousehold {
  /*
   * Sit, open a closed laptop by its lid grasp through the lid's own hinge,
   * let go and type on the fixed deck. An open lid skips the opening.
   * Parameter chain: The actor's chain, standing at the chair.
   * Parameter session: The seat, laptop, staged closing travel, text, hand and
   * settle.
   * Returns: The chain ending seated after the last key.
   */
  export function laptopSession<Chain extends AutoMovieMotionHumanChainCore>(
    chain: Chain,
    session: IAutoMovieMotionHumanScene.ILaptopSession,
  ): Chain {
    const seated: Chain = chain.act("sit", {
      seat: session.seat,
      hold: session.settle ?? 0.3,
    });
    const opened: Chain =
      session.closed === 0
        ? seated
        : seated.act("operate", {
            kind: {
              kind: "hinge",
              at: { kind: "prop", subject: session.laptop, point: "lid" },
              swing: -session.closed,
            },
            hand: session.hand ?? "right",
          });
    return opened.act("typeText", {
      keyboard: session.laptop,
      text: session.text,
    });
  }

  /*
   * Clear a mug: take it by its grip, carry it when the deposit is out of
   * reach, and set it into a receptacle's socket or on a mark for the next
   * person. The mug stays held until `placed` and rests on the receiving
   * support after `release`, ready for a following pickup. A receptacle too
   * small for the mug is refused by the deposit's own fit.
   * Parameter chain: The actor's chain, in reach of the mug.
   * Parameter clear: The mug, grip, hand, optional walk and deposit.
   * Returns: The chain ending with the hand free.
   */
  export function clearMug<Chain extends AutoMovieMotionHumanChainCore>(
    chain: Chain,
    clear: IAutoMovieMotionHumanScene.IClearMug,
  ): Chain {
    const hand: AutoMovieHumanSide = clear.hand ?? "right";
    const taken: Chain = chain.act("pickUp", {
      prop: clear.mug,
      handle: clear.handle,
      hand,
    });
    const carried: Chain =
      clear.walk === undefined ? taken : taken.act("walk", clear.walk);
    return carried.act("putDown", deposit(clear.mug, hand, clear.deposit));
  }

  /*
   * Wipe a surface with a held cleaning item and set the item down: the
   * cleanup contrast to clearing a mug, from the same reusable phases.
   * Parameter chain: The actor's chain, in reach of the item and the surface.
   * Parameter wipe: The item, grip, surface, circles, hand and stow.
   * Returns: The chain ending with the hand free.
   */
  export function wipeAndStow<Chain extends AutoMovieMotionHumanChainCore>(
    chain: Chain,
    wipe: IAutoMovieMotionHumanScene.IWipeAndStow,
  ): Chain {
    const hand: AutoMovieHumanSide = wipe.hand ?? "right";
    return chain
      .act("pickUp", { prop: wipe.item, handle: wipe.handle, hand })
      .act("wipe", {
        on: wipe.on,
        hand,
        ...(wipe.count === undefined ? {} : { count: wipe.count }),
      })
      .act("putDown", deposit(wipe.item, hand, wipe.stow));
  }
}

function deposit(
  prop: string,
  hand: AutoMovieHumanSide,
  target: IAutoMovieMotionHumanScene.IDeposit,
): IAutoMovieMotionHumanPutDown.IParams {
  return target.type === "receptacle"
    ? { type: "socket", prop, hand, onto: target.onto }
    : { type: "world", prop, hand, to: target.to };
}
