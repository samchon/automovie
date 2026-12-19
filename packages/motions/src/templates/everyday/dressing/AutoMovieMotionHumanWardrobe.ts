import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBindPartner,
  IAutoMovieMotionHumanCoatPartner,
  IAutoMovieMotionHumanDress,
  IAutoMovieMotionHumanDressPartner,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlaceOverHead,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPresentHand,
  IAutoMovieMotionHumanSlipRing,
  IAutoMovieMotionHumanTipHat,
  IAutoMovieMotionHumanWardrobeJacket,
  IAutoMovieMotionHumanWardrobeSide,
  IAutoMovieResult,
} from "@automovie/interface";

import { bindPartner as prepareBindPartner } from "../../../internal/apparel/bindPartner";
import { coatPartner as prepareCoatPartner } from "../../../internal/apparel/coatPartner";
import { dressPartner as prepareDressPartner } from "../../../internal/apparel/dressPartner";
import { presentHand as preparePresentHand } from "../../../internal/apparel/presentHand";
import { slipRing as prepareSlipRing } from "../../../internal/apparel/slipRing";
import { tipHat as prepareTipHat } from "../../../internal/apparel/tipHat";
import { declareJacketSeat } from "../../../internal/wardrobe/declareJacketSeat";
import { wardrobeDressHelmet } from "../../../internal/wardrobe/wardrobeDressHelmet";
import { wardrobeHeadwear } from "../../../internal/wardrobe/wardrobeHeadwear";
import { wardrobeJacketOn } from "../../../internal/wardrobe/wardrobeJacketOn";
import { wardrobePlaceOverHead } from "../../../internal/wardrobe/wardrobePlaceOverHead";
import { wardrobeThread } from "../../../internal/wardrobe/wardrobeThread";
import { wardrobeZip } from "../../../internal/wardrobe/wardrobeZip";

/** Put on headwear, pass a sleeve or shoe, and work a staged zip. */
export namespace AutoMovieMotionHumanWardrobe {
  /** An open-front jacket already held by the performer. */
  export type IJacketOn = Omit<IAutoMovieMotionHumanWardrobeJacket, "kind">;

  /**
   * A held jacket laid on the performer's collar, on the author's own clock.
   *
   * @template Instant The instants the phases name.
   */
  export interface IJacketSeat<Instant extends string = string>
    extends IJacketOn {
    /** The instant the hand starts toward the collar. */
    start: Instant;

    /** The instant the jacket is worn and the hand lets go. */
    worn: Instant;

    /** The instant the hand is back. */
    end: Instant;
  }

  /**
   * Lay a held jacket's wear socket on the performer's collar.
   *
   * Add the result to a composition that seats the jacket among other
   * movements. The chest wears the jacket from `worn`.
   *
   * @param props The held jacket, its carrying hand (the one that holds the
   *   jacket when absent) and the three instants.
   * @returns The placement to declare as a part.
   */
  export function prepareJacketSeat<Instant extends string>(
    props: IJacketSeat<Instant>,
  ): IAutoMovieMotionHumanOperand<Instant> {
    return declareJacketSeat(props);
  }

  /**
   * Seat a held open-front jacket on the wearer's shoulders.
   *
   * The jacket becomes worn and the carrying hand releases at `jacketWorn`.
   * At `relax`, either free hand may begin its own {@link thread} passage.
   *
   * @param context The staged jacket, entered grip and wearer.
   * @returns The prepared placement and recovery, or the findings.
   * @mechanics delegated
   */
  export function jacketOn(
    context: IAutoMovieMotionHumanActionContext<IJacketOn>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return wardrobeJacketOn(context);
  }

  /**
   * Put a held restraint on another performer's region and tie it.
   *
   * The partner wears the restraint from `stroke`. From then on the tied parts
   * stay within the link's slack until a later grip takes the restraint off.
   *
   * @param context The performer, restraint and partner's named regions.
   * @returns The prepared restraint and its tie, or the findings.
   */
  export function bindPartner(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBindPartner>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareBindPartner(context);
  }

  /**
   * Hold a jacket open at another performer's collar, then let them wear it.
   *
   * `collarReady` opens the hold for the sleeves. The partner's chest wears
   * the jacket from `jacketWorn`, and `relax` opens the cut.
   *
   * @param context The jacket, dressing hand, partner and hold.
   * @returns The prepared placement and transfer of custody, or the findings.
   */
  export function coatPartner(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCoatPartner>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareCoatPartner(context);
  }

  /**
   * Place a held accessory onto the recipient's named region.
   *
   * The recipient wears it from `stroke`, where the grip ends.
   *
   * @param context The dresser, held accessory and recipient's placement.
   * @returns The prepared placement, or the findings.
   */
  export function dressPartner(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDressPartner>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareDressPartner(context);
  }

  /**
   * Present a hand palm down, hold it available to a partner and return it.
   *
   * @param context The performer, hand and hold.
   * @returns The prepared presentation and return, or the findings.
   */
  export function presentHand(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPresentHand>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return preparePresentHand(context);
  }

  /**
   * Slide a held ring onto the finger of a partner's presented hand.
   *
   * The other hand steadies the partner's forearm from before the ring hand
   * arrives until after it leaves. The ring lines up beyond the fingertip at
   * `ready` and is worn from `strokeEnd`.
   *
   * @param context The dresser, held ring and partner's hand.
   * @returns The prepared approach and wear, or the findings.
   */
  export function slipRing(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSlipRing>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareSlipRing(context);
  }

  /**
   * Briefly lift a worn hat by the brim and reseat it where it sat.
   *
   * @param context The wearer, worn hat and acting hand.
   * @returns The prepared grip, lift and reseating, or the findings.
   */
  export function tipHat(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTipHat>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareTipHat(context);
  }

  /** The held prop, hand and manner left open by a headwear row. */
  export type IDressRow = Omit<IAutoMovieMotionHumanDress.IParams, "item">;

  /**
   * Put a held hat onto the crown.
   *
   * @param context The hat, hand and manner.
   * @returns The hat row of {@link dress}, or the findings.
   * @mechanics delegated
   */
  export function dressHat(
    context: IAutoMovieMotionHumanActionContext<IDressRow>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return wardrobeHeadwear(context, "hat");
  }

  /**
   * Put held glasses onto the bridge of the nose.
   *
   * @param context The glasses, hand and manner.
   * @returns The glasses row of {@link dress}, or the findings.
   * @mechanics delegated
   */
  export function dressGlasses(
    context: IAutoMovieMotionHumanActionContext<IDressRow>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return wardrobeHeadwear(context, "glasses");
  }

  /** The zip rows and the free hand that works the slider. */
  export type IZip = Omit<IAutoMovieMotionHumanWardrobeSide, "kind" | "held"> & {
    kind: "closeZip" | "openZip";
  };

  /** A held rigid helmet and its authored phase lengths. */
  export interface IHelmet {
    /** The helmet with `hold`, `brace` and `wear` sites. */
    prop: string;

    /**
     * Positive seconds from entry to clearing the crown.
     *
     * @exclusiveMinimum 0
     */
    lift: number;

    /**
     * Positive seconds from clearing the crown to seating the rim.
     *
     * @exclusiveMinimum 0
     */
    lower: number;

    /** Seconds to hold the seated helmet before releasing it. */
    seat: number;

    /** Time after release before the next action, in seconds. */
    recover: number;
  }

  /**
   * Lift a held rigid helmet above the crown and lower it onto the head.
   *
   * Enter gripping a side wall. The other hand grasps the opposite wall
   * by `lifted`, and both steady the shell at `placed`. Custody transfers
   * to the head at `release`, the decisive cue. The cut opens at `relax`.
   *
   * @param context The performer, helmet and authored phase lengths.
   * @returns The prepared lift, descent and wear, or the findings.
   * @mechanics delegated
   */
  export function dressHelmet(
    context: IAutoMovieMotionHumanActionContext<IHelmet>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return wardrobeDressHelmet(context);
  }

  /** A held neck loop, its recipient and the authored phase lengths. */
  export type IPlaceOverHead = IAutoMovieMotionHumanPlaceOverHead &
    Pick<IHelmet, "lift" | "lower" | "seat" | "recover">;

  /**
   * Lift a held neck loop over a stationary recipient's crown.
   *
   * Guide it to their nape at `placed`. The recipient wears it from
   * `release`, the decisive cue. The cut opens at `relax`.
   *
   * @param context The dresser, held loop, recipient and authored phases.
   * @returns The prepared placement and transfer of custody, or the findings.
   * @mechanics delegated
   */
  export function placeOverHead(
    context: IAutoMovieMotionHumanActionContext<IPlaceOverHead>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return wardrobePlaceOverHead(context);
  }

  /** One staged opening and its three phase lengths. */
  export interface IThread {
    /** The passage and its direction. */
    kind: "sleeveIn" | "sleeveOut" | "footwearOn" | "footwearOff";

    /** The garment's scene subject. */
    prop: string;

    /** The arm in the sleeve or the foot in the shoe. */
    side: AutoMovieHumanSide;

    /** Seconds from entry to the opening; the limb's natural time when absent. */
    approach?: number;

    /**
     * Positive seconds from the opening to the clear position; the limb's
     * natural time when absent.
     *
     * @exclusiveMinimum 0
     */
    passage?: number;

    /**
     * Positive seconds after the passage for the hand or foot to return; its
     * natural time when absent.
     *
     * @exclusiveMinimum 0
     */
    recover?: number;
  }

  /**
   * Thread or clear one sleeve, or put on or take off one rigid shoe.
   *
   * Stage the sleeve at the collar and name its side. For a shoe, enter
   * seated with the other foot planted. The opposite hand holds the shoe
   * for donning and takes it by the heel counter for removal.
   *
   * The sleeve emits `sleeveOpening` and `sleeveClear`. Footwear emits
   * `footwearOpening` and either `footwearWorn` or `footwearClear` at
   * the transfer of custody. `relax` opens the cut after recovery.
   *
   * @param context The staged garment, working side and phase lengths.
   * @returns The prepared passage, decisive at its completion, or the findings.
   * @see https://sites.cc.gatech.edu/gvu/people/faculty/greg.turk/paper_pages/2015_animating_human_dressing/index.html
   * @mechanics delegated
   */
  export function thread(
    context: IAutoMovieMotionHumanActionContext<IThread>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return wardrobeThread(context);
  }

  /**
   * Put a held hat on the crown or held glasses on the nose bridge.
   *
   * Enter holding the prop by its hold, with its `wear` socket prepared for the
   * destination. The hand that holds it acts when none is named. The other palm
   * steadies the hat at the temple, or the other index tip steadies the temple
   * arm of the glasses at the ear.
   *
   * A hat descends along the crown normal with its roll free. Glasses approach
   * the bridge square to the face. The head wears the prop from the decisive
   * `stroke`, and the steadying hand stays through `relax`, when standing and
   * walking cuts open.
   *
   * @param context The held prop, item, hand and manner.
   * @returns The prepared action and its wear, or the findings.
   * @see https://pmc.ncbi.nlm.nih.gov/articles/PMC6851484/
   * @mechanics delegated
   */
  export function dress(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDress.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return wardrobeHeadwear(context, context.params.item);
  }

  /**
   * Move the zip on a staged garment to its open or closed stop.
   *
   * Stage the garment with an articulated `zip` slider whose positive
   * travel moves its visible pull toward the closed stop. Use a free hand.
   * Closing advances from the displayed entry state to the upper stop and
   * opening returns to zero. The zip stays there after the action.
   *
   * The grip closes at `zipHeld`. The decisive `strokeEnd` ends the pull and
   * begins the return. `relax` marks the terminal cut.
   *
   * @param context The staged garment, side and zip row.
   * @returns The prepared reach, grip, pull and release, or the findings.
   * @mechanics delegated
   */
  export function wardrobe(
    context: IAutoMovieMotionHumanActionContext<IZip>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return wardrobeZip(context);
  }
}
