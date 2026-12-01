import type { AutoMovieMotionHumanChain } from "../chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../chain/AutoMovieMotionHumanChainCore";
import { sceneAttempt } from "../scene/internal/sceneAttempt";
import { sceneCanine } from "../scene/internal/sceneCanine";
import { sceneHousehold } from "../scene/internal/sceneHousehold";
import { sceneLookBack } from "../scene/internal/sceneLookBack";
import { sceneMobility } from "../scene/internal/sceneMobility";
import { sceneSocial } from "../scene/internal/sceneSocial";
import { sceneWinter } from "../scene/internal/sceneWinter";
import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanScene,
} from "@automovie/interface";


/**
 * Stock scene templates: short, recognizable beats composed from shipped
 * actions, each with an authored cue, outcome and outgoing state. A seed varies
 * free phrasing only; the written cue, outcome and contacts stay authoritative.
 * Each template appends to a chain, or returns the chains of its roles, so the
 * production appends what follows. Register the laws a template names in the
 * performance's `laws`. Parameter types are in
 * {@link IAutoMovieMotionHumanScene}.
 */
export namespace AutoMovieMotionHumanScene {
  /**
   * Look back at a target with an explicit body choice: a head-only `glance`
   * that keeps the walk or run on its route, a `planted` look that keeps both
   * feet, or a `stepTurn` whose feet turn in place to a heading while the head
   * leads. The cue's reaction time delays the gaze, the turning gait sets the
   * feet and `hold` lasts the look.
   *
   * @param chain The actor's chain.
   * @param look The target, cue, hold and body choice.
   * @returns The chain with the look-back appended.
   * @throws {AutoMovieMotionHumanRefusal} When performed, if the chosen body
   *   choice cannot bring the target into view, the carrier cannot yield the
   *   head, or the turn's path is blocked; choose the other explicit option.
   */
  export const lookBack: <Chain extends AutoMovieMotionHumanChainCore>(
    chain: Chain,
    look: IAutoMovieMotionHumanScene.ILookBack,
  ) => Chain = sceneLookBack;

  /**
   * Reach for one prop and correct to another during the approach. The first
   * pickup is cut at `change`, before its grip closes, so the first prop stays
   * on its support with no grip or transfer event; the second is taken.
   *
   * @param chain The actor's chain, the hand free.
   * @param reach Both targets, the change share and the hand.
   * @returns The chain ending in the corrected pickup.
   * @throws {AutoMovieMotionHumanRefusal} When `change` is not strictly between
   *   0 and 1.
   */
  export const retarget: <Chain extends AutoMovieMotionHumanChainCore>(
    chain: Chain,
    reach: IAutoMovieMotionHumanScene.IRetarget,
  ) => Chain = sceneAttempt.retarget;

  /**
   * An empty-air rehearsal swing at a scripted cue with no target contact: a
   * `novice` wide hook carried into one late stumble step, or a `composed`
   * straight swing, each ending in a settled stand of `settle` seconds.
   *
   * @param chain The actor's chain.
   * @param swing The style, air point, hand, carry side, cue and settle.
   * @returns The chain ending in the settled stand.
   */
  export const rehearsalSwing: <Chain extends AutoMovieMotionHumanChainCore>(
    chain: Chain,
    swing: IAutoMovieMotionHumanScene.IRehearsalSwing,
  ) => Chain = sceneAttempt.rehearsal;

  /**
   * Two actors at a restricted passage with an authored right of way: the
   * priority actor walks through while the other yields at its mark, may nod
   * the passer through, and resumes `wait` seconds (0.3 by default) after the
   * passer reaches its exit. The actions are anchored `<id>/<subject>/pass` and
   * `<id>/<subject>/yield`.
   *
   * @param passage Both roles, the priority, the wait and the nod.
   * @returns The first role's chain, then the second's, from film zero.
   */
  export const passage: (
    passage: IAutoMovieMotionHumanScene.IPassage,
  ) => AutoMovieMotionHumanScene.IPair = sceneSocial.passage;

  /**
   * A listener's cue-locked answer to a speaker: a head-only `look`, a look and
   * nod (`acknowledge`), or deliberate stillness (`still`), starting at the cue
   * after the listener's drawn reaction time. Holds and supports are kept, so a
   * later answer changes the addressee without resetting them.
   *
   * @param chain The listener's chain.
   * @param address The speaker, cue and response.
   * @returns The chain with the answer appended.
   */
  export const respond: <Chain extends AutoMovieMotionHumanChainCore>(
    chain: Chain,
    address: IAutoMovieMotionHumanScene.IAddress,
  ) => Chain = sceneSocial.respond;

  /**
   * The registered law of a wheelchair route's first stroke. It refuses an
   * opening narrower than the chair's rim span plus a forearm and the `margin`
   * (0.04 m by default) on each side, and a pushing hand that holds a prop,
   * then plans one handrim stroke.
   */
  export const wheelchairDoorway: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanScene.IWheelchairDoorway> =
    sceneMobility.wheelchairDoorway;

  /**
   * A manual wheelchair route through a declared doorway. For a held leaf, a
   * named helper opens it first with the registered `openDoor` law, and the
   * rider's first stroke starts when the opening ends. Register
   * `wheelchairDoorway`, `AutoMovieMotionHumanRide.handrimStroke` and, for a
   * held leaf, `AutoMovieMotionHumanRide.travelLeaf.openDoor`. The chair's
   * travel is its authored trajectory.
   *
   * @param chain The rider's chain, seated on the chair.
   * @param route The doorway stroke, further strokes and leaf handling.
   * @returns The rider's chain and, for a held leaf, the helper's chain.
   */
  export const wheelchairRoute: <Chain extends AutoMovieMotionHumanChainCore>(
    chain: Chain,
    route: IAutoMovieMotionHumanScene.IWheelchairRoute,
  ) => AutoMovieMotionHumanScene.IAssisted<Chain> =
    sceneMobility.wheelchairRoute;

  /**
   * A cane, crutch or walker route: one aid-walk leg, a pause standing with the
   * aid anchored `<id>/pause`, and an optional second leg. A named helper comes
   * to the chosen side during the pause and offers an open palm. Register
   * `AutoMovieMotionHumanGait.aidWalk`.
   *
   * @param chain The actor's chain, holding the aid.
   * @param route The legs, the pause and the optional helper.
   * @returns The actor's chain and, with help, the helper's chain.
   */
  export const aidRoute: <Chain extends AutoMovieMotionHumanChainCore>(
    chain: Chain,
    route: IAutoMovieMotionHumanScene.IAidRoute,
  ) => AutoMovieMotionHumanScene.IAssisted<Chain> = sceneMobility.aidRoute;

  /**
   * The registered law of a snowboard ride. It refuses an `edgeAt` not strictly
   * inside the ride's duration, a foot that is not on the board's
   * `frontBinding` or `rearBinding`, and an edge that is not below the other
   * edge and on the snow plane at `edgeAt`; it publishes `edge` then.
   */
  export const snowboardRide: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanScene.ISnowboardRide> =
    sceneWinter.snowboardRide;

  /**
   * The registered law of a seated runner-sled ride: a sit carried by the
   * sled's authored trajectory. It refuses a seat without the sled as carrier, a
   * deck narrower than the seated hips and a gripping hand that holds a prop or
   * has no `leftRail` or `rightRail` to hold.
   */
  export const sledRide: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanScene.ISledRide> =
    sceneWinter.sledRide;

  /**
   * A snowboard run: step onto the staged board, ride it with the chosen edge
   * change, and step off after a stop or stay bound to continue. Register
   * `AutoMovieMotionHumanRide.Surface.supportStep` and `snowboardRide`.
   *
   * @param chain The rider's chain, standing beside the board.
   * @param run The mount point, the ride and the optional dismount.
   * @returns The chain ending bound on the board or standing beside it.
   */
  export const snowboardRun: <Chain extends AutoMovieMotionHumanChainCore>(
    chain: Chain,
    run: IAutoMovieMotionHumanScene.ISnowboardRun,
  ) => Chain = sceneWinter.snowboardRun;

  /**
   * A sled run: sit on the stationary sled, ride its authored descent within
   * the sit's hold, and stand up off it. Register `sledRide`.
   *
   * @param chain The rider's chain, standing at the sled.
   * @param run The ride and the side to stand up to.
   * @returns The chain ending standing beside the sled.
   */
  export const sledRun: <Chain extends AutoMovieMotionHumanChainCore>(
    chain: Chain,
    run: IAutoMovieMotionHumanScene.ISledRun,
  ) => Chain = sceneWinter.sledRun;

  /**
   * Sit, open a closed laptop by its `lid` grasp through its `hinge`, let go
   * and type on the fixed deck. An open lid (`closed: 0`) skips the opening.
   *
   * @param chain The actor's chain, standing at the chair.
   * @param session The seat, laptop, staged closing travel, text and hand.
   * @returns The chain ending seated after the last key.
   */
  export const laptopSession: <Chain extends AutoMovieMotionHumanChainCore>(
    chain: Chain,
    session: IAutoMovieMotionHumanScene.ILaptopSession,
  ) => Chain = sceneHousehold.laptopSession;

  /**
   * Clear a mug: take it by its grip, optionally walk, and set it into a
   * receptacle's socket or on a mark. The mug stays held until `placed`.
   *
   * @param chain The actor's chain, in reach of the mug.
   * @param clear The mug, grip, hand, optional walk and deposit.
   * @returns The chain ending with the hand free.
   * @throws {AutoMovieMotionHumanRefusal} When performed, if the deposit does
   *   not fit the receptacle or lies out of reach.
   */
  export const clearMug: <Chain extends AutoMovieMotionHumanChainCore>(
    chain: Chain,
    clear: IAutoMovieMotionHumanScene.IClearMug,
  ) => Chain = sceneHousehold.clearMug;

  /**
   * Take a cleaning item, wipe a surface with it and set it down.
   *
   * @param chain The actor's chain, in reach of the item and the surface.
   * @param wipe The item, grip, surface, circles, hand and stow.
   * @returns The chain ending with the hand free.
   */
  export const wipeAndStow: <Chain extends AutoMovieMotionHumanChainCore>(
    chain: Chain,
    wipe: IAutoMovieMotionHumanScene.IWipeAndStow,
  ) => Chain = sceneHousehold.wipeAndStow;

  /**
   * A human partner's half of a cued dog beat: approach the dog's named site at
   * the shared cue, then optionally pat it. Layer the dog's own attention with
   * `AutoMovieArchetypeCanineAttention.layer` on its ride.
   *
   * @param chain The partner's chain.
   * @param partner The dog, cue, site, hand and whether to touch.
   * @returns The chain ending at the dog.
   */
  export const dogPartner: <Chain extends AutoMovieMotionHumanChainCore>(
    chain: Chain,
    partner: IAutoMovieMotionHumanScene.IDogPartner,
  ) => Chain = sceneCanine;

  /** An actor's chain and, when the template names one, a helper's chain. */
  export interface IAssisted<Chain extends AutoMovieMotionHumanChainCore> {
    /** The actor's chain, with the template appended. */
    actor: Chain;

    /** The helper's chain, starting at film zero. */
    helper?: AutoMovieMotionHumanChain;
  }

  /** The chains a two-actor template returns, in its roles' order. */
  export type IPair = readonly [
    AutoMovieMotionHumanChain,
    AutoMovieMotionHumanChain,
  ];
}
