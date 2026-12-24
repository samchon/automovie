import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanTemplateParams,
} from "@automovie/interface";

import { SIGNING_STYLE } from "../../../internal/signing/SIGNING_STYLE";
import { signedPhrase } from "../../../internal/signing/signedPhrase";

/**
 * Signed language with both hands, the head, the trunk and the face.
 *
 * A sign is authored by its handshape, location, movement and orientation. The template
 * holds no dictionary: which signs say a sentence, and whether they say it well, is for a
 * signer of that language to decide. For letters on a hand that stays up use
 * `AutoMovieMotionHumanExpressive.fingerspell`.
 */
export namespace AutoMovieMotionHumanSignLanguage {
  /** One hand in one sign. */
  export type ISignPose = signedPhrase.IPose;

  /** One sign with everything that is said at the same time. */
  export type ISignBeat = signedPhrase.IBeat;

  /** The inputs of `signPhrase`. */
  export interface ISignPhrase extends IAutoMovieMotionHumanTemplateParams {
    /** The hand that leads. */
    readonly dominantHand: AutoMovieHumanSide;

    /**
     * The signs in order.
     *
     * @minItems 1
     */
    readonly beats: readonly ISignBeat[];

    /** The base hand and the sizes of taps, arcs and cues of the head; `SIGNING` when absent. */
    readonly style?: signedPhrase.IStyle;

    /** Seconds of the way back to rest; that of the first sign when absent. @exclusiveMinimum 0 */
    readonly retract?: number;
  }

  /** How `signPhrase` looks where its signs leave it open. */
  export const SIGNING = SIGNING_STYLE;

  /**
   * Sign a phrase over the posture the signer is in, standing or seated. The hands rise
   * from rest to the first sign and go back after the last.
   *
   * The hands are at sign `k` at `sign<k>` and leave it at `sign<k>Leave`. Repetitions end
   * at `sign<k>End`. An arc passes its top at `sign<k>Over`, ends at `sign<k>To` and is
   * left at `sign<k>ToLeave`. A nod or a shake lasts as long as its sign, and every other
   * cue is there from `sign<k>` until the sign is left.
   *
   * @param props The leading hand, the signs and the way back.
   * @returns The play.
   */
  export function signPhrase(props: ISignPhrase): IAutoMovieMotionHumanPlay {
    return signedPhrase({ ...props, style: props.style ?? SIGNING_STYLE });
  }
}
