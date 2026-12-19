import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSelfAction,
  IAutoMovieResult,
} from "@automovie/interface";

import { coveredSob } from "../../../internal/human-expression/coveredSob";
import { planHumanLaugh } from "../../../internal/human-expression/planHumanLaugh";
import { planHumanPainClutch } from "../../../internal/human-expression/planHumanPainClutch";
import { planHumanVocalize } from "../../../internal/human-expression/planHumanVocalize";
import { selfAction as prepareSelfAction } from "../../../internal/human-expression/selfAction";

/** Visible jaw, trunk and hand action templates for expressive beats. */
export namespace AutoMovieMotionHumanExpression {
  /** A sustained scream or a single shouted syllable. */
  export type VocalKind = "scream" | "shout";

  /** The vocal action's shape and optional dwell. */
  export interface IVocalize {
    /** The shape of the vocal effort. */
    kind: VocalKind;

    /** Seconds between `voice` and `recover`, using the kind's dwell when absent. */
    hold?: number;
  }

  /** The area a hand clutches. */
  export type PainSite = "head" | "chest" | "back" | "neck";

  /** The site, hand and dwell of a pain clutch. */
  export interface IPainClutch {
    /** The sore area. */
    site: PainSite;

    /** The hand to use. The dominant hand when absent. */
    hand?: AutoMovieHumanSide;

    /** Seconds between `grip` and `release`. Defaults to 0.75. */
    hold?: number;
  }

  /** The roll's joints, repetition count and timing manner. */
  export interface IRoll extends Pick<
    IAutoMovieMotionHumanSelfAction.IParams,
    "count" | "manner"
  > {
    /** Roll the neck alone or both shoulder girdles together. */
    kind: "neckRoll" | "shoulderRoll";
  }

  /**
   * Roll the neck or the shoulders, stretch overhead, raise both fists in
   * victory or pump one fist.
   *
   * A roll makes two orbits and a pump three beats unless `count` says
   * otherwise. The pump takes the dominant fist unless `hand` names one. A cut
   * opens at `recover`.
   *
   * Events: `strokeStart`, `strokeEnd` and `recover`, with a `rollPeak` per
   * orbit or a `pump` per beat.
   *
   * @param context The occurrence and the selected action.
   * @returns The prepared action.
   */
  export function selfAction(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSelfAction.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareSelfAction(context);
  }

  /**
   * Laugh in six successive pulses of the jaw, chest and shoulders.
   *
   * Sound can start at `voice`, and a `note` marks each pulse, about 210 ms
   * apart as Provine and Yong (1991) measured. The angles, the number of notes
   * and the entry and recovery times are provisional. A cut opens at `recover`.
   *
   * @param context The occurrence and its entry support.
   * @returns The prepared laugh.
   * @see https://doi.org/10.1111/j.1439-0310.1991.tb00298.x
   */
  export function laugh(
    context: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return planHumanLaugh(context);
  }

  /**
   * Cover the face with the right palm while the shoulders heave with sobs.
   *
   * The palm stays on the cheek from `cover` to `release`, and eight sobs shake
   * the chest meanwhile (Gross, Fredrickson and Levenson 1994 measured the
   * changed breathing of crying). The hold, the count and the angles are
   * provisional. A cut opens at `release`.
   *
   * @param context The occurrence and its entry support.
   * @returns The prepared sob.
   * @see https://doi.org/10.1111/j.1469-8986.1994.tb01049.x
   */
  export function cry(
    context: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return coveredSob(context);
  }

  /**
   * Open the jaw and recruit the upper body for a scream or a shout.
   *
   * A scream lifts the head and the shoulders, and a shout brings the head
   * forward. Schulman (1989) measured larger jaw movement in loud speech. The
   * timing and the angles are provisional. Sound can start at `voice`, and a
   * cut opens at `recover`.
   *
   * @param context The occurrence with its vocal kind and optional dwell.
   * @returns The prepared vocal effort.
   * @see https://pubmed.ncbi.nlm.nih.gov/2921412/
   */
  export function vocalize(
    context: IAutoMovieMotionHumanActionContext<IVocalize>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return planHumanVocalize(context);
  }

  /**
   * Guard a sore area and clutch it with one hand.
   *
   * The palm goes to the temple, the sternum or the side of the neck, and the
   * back of the hand to the lower back. It stays there from `grip` to `release`,
   * where a cut opens. Keefe et al. (1984) observed guarding and touching in
   * low-back pain. The guards, the timing and the other sites are provisional.
   *
   * @param context The occurrence with its site, hand and optional dwell.
   * @returns The prepared guard and clutch.
   * @see https://pubmed.ncbi.nlm.nih.gov/6238269/
   * @see https://pubmed.ncbi.nlm.nih.gov/40359619/
   */
  export function painClutch(
    context: IAutoMovieMotionHumanActionContext<IPainClutch>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return planHumanPainClutch(context);
  }
}
