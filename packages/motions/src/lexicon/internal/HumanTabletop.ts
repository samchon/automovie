import type {
  IAutoMovieMotionHumanPickUp,
  IAutoMovieMotionHumanPutDown,
  IAutoMovieMotionHumanTabletop,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanHandling } from "../../handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Tabletop handling composed from `pickUp` and `putDown`: a chess move with its
 * capture, a deal round the seats, cards laid face up, a shuffle's two held
 * packets joined, a chip stack pushed to the pot, notes counted out and a die
 * released onto the table. Each prop is picked up from its support and put down
 * on its next one, so its subject has exactly one owner at every instant, and
 * placement does the reach check: a seat or square beyond the arm is refused
 * with its distance. A move names its board state, so an occupied target square
 * without its capture is refused before anything moves, as FIDE's laws forbid
 * it (article 3.1).
 *
 * Duration: each prop takes a pick up and a put down, so a reach-to-grasp time
 * per transport (about 0.5 s for a 0.4 m reach, `IAutoMovieMotionHumanPickUp`),
 * a 0.15 s load, a 0.2 s release and the return; the moves add no timing of
 * their own (provisional: no study of tabletop speeds). A chess move is one
 * pick and one place, a deal one pair per seat.
 */
export namespace HumanTabletop {
  /*
   * Play the public pick up template after a chain's acts.
   * Parameter chain: The chain the act continues.
   * Parameter params: The prop, its handle, the hand and the lift.
   * Returns: The chain after the pick up.
   */
  function pick(
    chain: AutoMovieMotionHumanChain,
    params: IAutoMovieMotionHumanPickUp.IParams,
  ): AutoMovieMotionHumanChain {
    return chain.play({
      name: "pickUp",
      template: AutoMovieMotionHumanHandling.pickUp,
      params,
    });
  }

  /*
   * Play the public put down template after a chain's acts.
   * Parameter chain: The chain the act continues.
   * Parameter params: The prop, where it goes and the hand.
   * Returns: The chain after the put down.
   */
  function put(
    chain: AutoMovieMotionHumanChain,
    params: IAutoMovieMotionHumanPutDown.IParams,
  ): AutoMovieMotionHumanChain {
    return chain.play({
      name: "putDown",
      template: AutoMovieMotionHumanHandling.putDown,
      params,
    });
  }

  /*
   * Move a chess piece to a square, first setting a captured piece aside.
   * Parameter chain: The chain the move continues.
   * Parameter params: The board, piece, target, board state and capture.
   * Returns: The chain after the move.
   * When the piece is not on the board, the target is
   * occupied without its capture, the capture is not on the target, or a
   * capture has no place aside.
   */
  export function chessMove(
    chain: AutoMovieMotionHumanChain,
    params: IAutoMovieMotionHumanTabletop.IChessMove,
  ): AutoMovieMotionHumanChain {
    // The board's pieces are read once, where the authored state enters.
    const pieces: string[] = [];
    let stands: boolean = false;
    for (const [, standing] of Object.entries(params.occupancy)) {
      pieces.push(standing!);
      if (standing === params.piece) stands = true;
    }
    if (!stands)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "piece",
        value: params.piece,
        feasible: {
          kind: "alternatives",
          values: pieces,
        },
        reason: "the moving piece stands on no square of the board",
        fix: "name a piece the board state places on a square",
      });
    const occupant: string | undefined = params.occupancy[params.to];
    if (occupant !== undefined && occupant !== params.capture)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "to",
        value: params.to,
        feasible: { kind: "alternatives", values: [occupant] },
        reason: `${params.to} is occupied by ${occupant}, which the move does not capture`,
        fix: `capture ${occupant} or move to an empty square`,
      });
    if (params.capture !== undefined && occupant !== params.capture)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "capture",
        value: params.capture,
        feasible: {
          kind: "alternatives",
          values: occupant === undefined ? [] : [occupant],
        },
        reason: `${params.capture} does not stand on ${params.to}`,
        fix: "capture the piece on the target square",
      });
    const hand: IAutoMovieMotionHumanTabletop.IChessMove["hand"] =
      params.hand ?? "right";
    let next: AutoMovieMotionHumanChain = chain;
    if (params.capture !== undefined) {
      const aside: IAutoMovieVector3 | undefined = params.aside;
      if (aside === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "aside",
          value: "absent",
          feasible: null,
          reason:
            "a captured piece is lifted off the board to a place beside it",
          fix: "give `aside`, a world point beside the board",
        });
      next = put(
        pick(next, { prop: params.capture, handle: "grip", hand, lift: 0.05 }),
        { prop: params.capture, to: aside, hand },
      );
    }
    return put(
      pick(next, { prop: params.piece, handle: "grip", hand, lift: 0.05 }),
      {
        prop: params.piece,
        onto: { prop: params.board, point: params.to, via: "base" },
        hand,
      },
    );
  }

  /*
   * Deal cards from the top of the deck round the seats, face down.
   * Parameter chain: The chain the deal continues.
   * Parameter params: The cards in dealing order, the seats and the hand.
   * Returns: The chain after the deal.
   * When no seat is named; the placement refuses a seat
   * beyond the arm with its distance.
   */
  export function deal(
    chain: AutoMovieMotionHumanChain,
    params: IAutoMovieMotionHumanTabletop.IDeal,
  ): AutoMovieMotionHumanChain {
    if (params.seats.length === 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "seats",
        value: 0,
        feasible: null,
        reason: "a deal needs at least one seat",
        fix: "name each seat's place",
      });
    const hand: IAutoMovieMotionHumanTabletop.IDeal["hand"] =
      params.hand ?? "right";
    return params.cards.reduce(
      (
        next: AutoMovieMotionHumanChain,
        card: string,
        i: number,
      ): AutoMovieMotionHumanChain =>
        put(pick(next, { prop: card, handle: "grip", hand, lift: 0.04 }), {
          prop: card,
          to: params.seats[i % params.seats.length]!,
          hand,
        }),
      chain,
    );
  }

  /*
   * Lay cards at given places and attitudes, such as revealing them face up.
   * Parameter chain: The chain the laying continues.
   * Parameter params: The cards and each one's place.
   * Returns: The chain after the cards are laid.
   * When cards and places differ in number.
   */
  export function lay(
    chain: AutoMovieMotionHumanChain,
    params: IAutoMovieMotionHumanTabletop.ILay,
  ): AutoMovieMotionHumanChain {
    if (params.cards.length !== params.places.length)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "places",
        value: params.places.length,
        feasible: {
          kind: "range",
          minimum: params.cards.length,
          maximum: params.cards.length,
          unit: "",
        },
        reason: "each laid card needs exactly one place",
        fix: "give one place per card",
      });
    const hand: IAutoMovieMotionHumanTabletop.ILay["hand"] =
      params.hand ?? "right";
    return params.cards.reduce(
      (
        next: AutoMovieMotionHumanChain,
        card: string,
        i: number,
      ): AutoMovieMotionHumanChain =>
        put(pick(next, { prop: card, handle: "grip", hand, lift: 0.04 }), {
          prop: card,
          to: params.places[i]!.at,
          rotation: params.places[i]!.rotation,
          hand,
        }),
      chain,
    );
  }

  /*
   * Lift a shuffle's two packets, one in each hand, and join them.
   * Parameter chain: The chain the shuffle continues.
   * Parameter params: The two packets' carrying cards, the left packet's top and
   * the deck's place.
   * Returns: The chain after the packets are joined.
   */
  export function shuffle(
    chain: AutoMovieMotionHumanChain,
    params: IAutoMovieMotionHumanTabletop.IShuffle,
  ): AutoMovieMotionHumanChain {
    const lifted: AutoMovieMotionHumanChain = pick(
      pick(chain, {
        prop: params.left,
        handle: "grip",
        hand: "left",
        lift: 0.05,
      }),
      { prop: params.right, handle: "grip", hand: "right", lift: 0.05 },
    );
    return put(put(lifted, { prop: params.left, to: params.at, hand: "left" }), {
      prop: params.right,
      onto: { prop: params.leftTop, point: "top", via: "base" },
      hand: "right",
    });
  }

  /*
   * Carry a stack on its bottom prop to a new place, as a chip stack is pushed
   * to the pot.
   * Parameter chain: The chain the push continues.
   * Parameter params: The stack's bottom prop and its destination.
   * Returns: The chain after the stack is set down.
   */
  export function push(
    chain: AutoMovieMotionHumanChain,
    params: IAutoMovieMotionHumanTabletop.IPush,
  ): AutoMovieMotionHumanChain {
    const hand: IAutoMovieMotionHumanTabletop.IPush["hand"] =
      params.hand ?? "right";
    return put(
      pick(chain, { prop: params.stack, handle: "grip", hand, lift: 0.01 }),
      { prop: params.stack, to: params.to, hand },
    );
  }

  /*
   * Take a die up and release it onto the table at its place.
   * Parameter chain: The chain the roll continues.
   * Parameter params: The die and its resting place.
   * Returns: The chain after the die rests.
   */
  export function roll(
    chain: AutoMovieMotionHumanChain,
    params: IAutoMovieMotionHumanTabletop.IRoll,
  ): AutoMovieMotionHumanChain {
    const hand: IAutoMovieMotionHumanTabletop.IRoll["hand"] =
      params.hand ?? "right";
    return put(
      pick(chain, { prop: params.die, handle: "grip", hand, lift: 0.08 }),
      { prop: params.die, to: params.to, yaw: 90, hand },
    );
  }
}
