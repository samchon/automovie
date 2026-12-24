import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetProportional,
} from "@automovie/interface";

import type { IHandPhrase } from "../../../../internal/gesture/IHandPhrase";
import type { IHandPlace } from "../../../../internal/gesture/IHandPlace";
import { handPhrase } from "../../../../internal/gesture/handPhrase";
import { handPlace } from "../../../../internal/gesture/handPlace";
import { speechBeats } from "../../../../internal/gesture/speechBeats";
import type { handDigits } from "../../../../internal/hand/handDigits";

/**
 * Declares hand gestures that flow with speech.
 *
 * `phrase` and `beat` return a clock and the operations on it. Every arrival of
 * the hands is an instant with a name of its own. Pin it to a stressed syllable
 * with `AutoMovieMotionHumanChain.sync`, and the hands prepare ahead of it.
 *
 * @example
 *   // The right hand offers an idea and sweeps it aside, without a rest between.
 *   const { clock, operations } = AutoMovieMotionHumanCoSpeech.phrase({
 *     beats: [
 *       { name: "offer", hands: [{ side: "right", at: offered, fingers: "eased" }] },
 *       { name: "sweep", hands: [{ side: "right", at: aside }], hold: 0.3 },
 *     ],
 *   });
 */
export namespace AutoMovieMotionHumanCoSpeech {
  /**
   * Join gesture beats in the air, returning to rest only after the last one.
   *
   * The clock opens with `prepare`. Each beat's `name` is the arrival of its
   * hands, `<name>End` the end of its strokes and `<name>Leave` the end of its
   * hold, where it has them.
   *
   * @param props The beats, the return and the manner.
   * @returns The clock and what the hands and digits do on it.
   */
  export function phrase(props: IPhrase): IStaged {
    return handPhrase(props);
  }

  /**
   * Beat time to speech with one or both hands.
   *
   * The clock names the lift before each stress `raised1`, `raised2` and so on,
   * and the stress itself `beat1`, `beat2` and so on.
   *
   * @param props The hands with the two ends of a beat, the count and the times.
   * @returns The clock and what the hands and digits do on it.
   */
  export function beat(props: IBeats): IStaged {
    return handPhrase(speechBeats(props));
  }

  /**
   * State a palm's frame in the performer's own proportions.
   *
   * The place is stated for the hand that acts, so one place serves both.
   *
   * @param side The hand.
   * @param place Where the palm is, where the fingers point and what it faces.
   * @returns The frame, read live.
   */
  export function place(
    side: AutoMovieHumanSide,
    place: IPlace,
  ): IAutoMovieMotionFrameTargetProportional {
    return handPlace(side, place);
  }

  /** The parameters of {@link phrase}. */
  export type IPhrase = IHandPhrase;

  /** One beat of a {@link phrase}. */
  export type IBeat = IHandPhrase.IBeat;

  /** One hand at one beat of a {@link phrase}. */
  export type IHand = IHandPhrase.IHand;

  /** A palm's place, stated for the hand that acts. */
  export type IPlace = IHandPlace;

  /** The digits of a gesturing hand. */
  export type Fingers = handDigits.Fingers;

  /** The clock and the operations of a phrase. */
  export type IStaged = handPhrase.IPhrase;

  /** The parameters of {@link beat}. */
  export type IBeats = speechBeats.IProps;

  /** The two ends of a beat, stated for the hand that acts. */
  export type IBeatStyle = speechBeats.IStyle;

  /**
   * Styles of a beat, 4 to 8 cm for an average forearm. The places are authored
   * choices ahead of the lower chest.
   */
  export const BEATS = {
    /** The wrist flicks the open hand down. */
    flick: {
      raised: {
        at: { out: 0.7, up: -0.3, ahead: 1.05, fingers: { x: -0.3, y: 0.5, z: 1 }, palm: { x: -1, y: 0.4, z: 0 } },
        fingers: "eased",
      },
      struck: {
        at: { out: 0.75, up: -0.46, ahead: 1.1, fingers: { x: -0.2, y: -0.3, z: 1 }, palm: { x: -1, y: 0.4, z: 0 } },
      },
    },

    /** The forearm taps the level hand down. */
    tap: {
      raised: {
        at: { out: 0.7, up: -0.25, ahead: 1.05, fingers: { x: -0.3, y: 0, z: 1 }, palm: { x: -1, y: -0.6, z: 0 } },
        fingers: "eased",
      },
      struck: {
        at: { out: 0.7, up: -0.55, ahead: 1.05, fingers: { x: -0.3, y: 0, z: 1 }, palm: { x: -1, y: -0.6, z: 0 } },
      },
    },

    /** The turned-up hand opens at the stress. */
    openPulse: {
      raised: {
        at: { out: 0.7, up: -0.3, ahead: 1, fingers: { x: -0.4, y: 0.2, z: 1 }, palm: { x: -0.5, y: 1, z: 0 } },
        fingers: [
          { type: "pose", digit: "thumb", flexion: [15, 20, 20] },
          { type: "pose", digit: "index", flexion: [30, 35, 20] },
          { type: "pose", digit: "middle", flexion: [35, 40, 20] },
          { type: "pose", digit: "ring", flexion: [40, 40, 20] },
          { type: "pose", digit: "little", flexion: [40, 40, 20] },
        ],
      },
      struck: {
        at: { out: 0.9, up: -0.45, ahead: 1.1, fingers: { x: 0, y: 0.1, z: 1 }, palm: { x: -0.2, y: 1, z: 0 } },
        fingers: "count5",
      },
    },

    /** The thumb and the index, pinched, mark an exact point. */
    pinchPulse: {
      raised: {
        at: { out: 0.6, up: -0.15, ahead: 1.05, fingers: { x: -0.3, y: 0.6, z: 1 }, palm: { x: -0.4, y: -0.3, z: 1 } },
        fingers: "ok",
      },
      struck: {
        at: { out: 0.6, up: -0.4, ahead: 1.15, fingers: { x: -0.3, y: 0.2, z: 1 }, palm: { x: -0.4, y: -0.8, z: 1 } },
      },
    },
  } as const satisfies Record<string, IBeatStyle>;
}
