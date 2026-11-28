import { HUMAN_GESTURE_EMBLEM_AIR_QUOTES } from "../../lexicon/presets/HUMAN_GESTURE_EMBLEM_AIR_QUOTES";
import { HUMAN_GESTURE_EMBLEM_COME_HERE } from "../../lexicon/presets/HUMAN_GESTURE_EMBLEM_COME_HERE";
import { HUMAN_GESTURE_EMBLEM_COUNT_FIVE } from "../../lexicon/presets/HUMAN_GESTURE_EMBLEM_COUNT_FIVE";
import { HUMAN_GESTURE_EMBLEM_COUNT_FOUR } from "../../lexicon/presets/HUMAN_GESTURE_EMBLEM_COUNT_FOUR";
import { HUMAN_GESTURE_EMBLEM_COUNT_ONE } from "../../lexicon/presets/HUMAN_GESTURE_EMBLEM_COUNT_ONE";
import { HUMAN_GESTURE_EMBLEM_COUNT_THREE } from "../../lexicon/presets/HUMAN_GESTURE_EMBLEM_COUNT_THREE";
import { HUMAN_GESTURE_EMBLEM_COUNT_TWO } from "../../lexicon/presets/HUMAN_GESTURE_EMBLEM_COUNT_TWO";
import { HUMAN_GESTURE_EMBLEM_CROSSED_FINGERS } from "../../lexicon/presets/HUMAN_GESTURE_EMBLEM_CROSSED_FINGERS";
import { HUMAN_GESTURE_EMBLEM_DONT_KNOW } from "../../lexicon/presets/HUMAN_GESTURE_EMBLEM_DONT_KNOW";
import { HUMAN_GESTURE_EMBLEM_FINGER_SNAP } from "../../lexicon/presets/HUMAN_GESTURE_EMBLEM_FINGER_SNAP";
import { HUMAN_GESTURE_EMBLEM_HALT } from "../../lexicon/presets/HUMAN_GESTURE_EMBLEM_HALT";
import { HUMAN_GESTURE_EMBLEM_HANDS_UP } from "../../lexicon/presets/HUMAN_GESTURE_EMBLEM_HANDS_UP";
import { HUMAN_GESTURE_EMBLEM_OK_SIGN } from "../../lexicon/presets/HUMAN_GESTURE_EMBLEM_OK_SIGN";
import { HUMAN_GESTURE_EMBLEM_PALMS_TOGETHER } from "../../lexicon/presets/HUMAN_GESTURE_EMBLEM_PALMS_TOGETHER";
import { HUMAN_GESTURE_EMBLEM_SHAKE_FIST } from "../../lexicon/presets/HUMAN_GESTURE_EMBLEM_SHAKE_FIST";
import { HUMAN_GESTURE_EMBLEM_THUMBS_DOWN } from "../../lexicon/presets/HUMAN_GESTURE_EMBLEM_THUMBS_DOWN";
import { HUMAN_GESTURE_EMBLEM_THUMBS_UP } from "../../lexicon/presets/HUMAN_GESTURE_EMBLEM_THUMBS_UP";
import { HUMAN_GESTURE_EMBLEM_VICTORY_SIGN } from "../../lexicon/presets/HUMAN_GESTURE_EMBLEM_VICTORY_SIGN";

/*
 * The gesture family's emblems (`AutoMovieMotionHumanGesture`).
 *
 * Presets, named parameter values spread into a law's parameters beside the
 * hold; a preset adds no method:
 *
 * - `EMBLEM_PALMS_TOGETHER`: The values the `palmsTogether` row of `HumanEmblem`
 *   fixes on `gesture`, spread into its parameters.
 * - `EMBLEM_HANDS_UP`: The values the `handsUp` row of `HumanEmblem` fixes on
 *   `gesture`, spread into its parameters.
 * - `EMBLEM_HALT`: The values the `halt` row of `HumanEmblem` fixes on `gesture`,
 *   spread into its parameters.
 * - `EMBLEM_COME_HERE`: The values the `comeHere` row of `HumanEmblem` fixes on
 *   `gesture`, spread into its parameters.
 * - `EMBLEM_DONT_KNOW`: The values the `dontKnow` row of `HumanEmblem` fixes on
 *   `gesture`, spread into its parameters.
 * - `EMBLEM_THUMBS_UP`: The values the `thumbsUp` row of `HumanEmblem` fixes on
 *   `gesture`, spread into its parameters.
 * - `EMBLEM_THUMBS_DOWN`: The values the `thumbsDown` row of `HumanEmblem` fixes
 *   on `gesture`, spread into its parameters.
 * - `EMBLEM_OK_SIGN`: The values the `okSign` row of `HumanEmblem` fixes on
 *   `gesture`, spread into its parameters.
 * - `EMBLEM_VICTORY_SIGN`: The values the `victorySign` row of `HumanEmblem`
 *   fixes on `gesture`, spread into its parameters.
 * - `EMBLEM_CROSSED_FINGERS`: The values the `crossedFingers` row of
 *   `HumanEmblem` fixes on `gesture`, spread into its parameters.
 * - `EMBLEM_COUNT_ONE`: The values the `countOne` row of `HumanEmblem` fixes on
 *   `gesture`, spread into its parameters.
 * - `EMBLEM_COUNT_TWO`: The values the `countTwo` row of `HumanEmblem` fixes on
 *   `gesture`, spread into its parameters.
 * - `EMBLEM_COUNT_THREE`: The values the `countThree` row of `HumanEmblem` fixes
 *   on `gesture`, spread into its parameters.
 * - `EMBLEM_COUNT_FOUR`: The values the `countFour` row of `HumanEmblem` fixes on
 *   `gesture`, spread into its parameters.
 * - `EMBLEM_COUNT_FIVE`: The values the `countFive` row of `HumanEmblem` fixes on
 *   `gesture`, spread into its parameters.
 * - `EMBLEM_SHAKE_FIST`: The values the `shakeFist` row of `HumanEmblem` fixes on
 *   `gesture`, spread into its parameters.
 * - `EMBLEM_FINGER_SNAP`: The values the `fingerSnap` row of `HumanEmblem` fixes
 *   on `gesture`, spread into its parameters.
 * - `EMBLEM_AIR_QUOTES`: The values the `airQuotes` row of `HumanEmblem` fixes on
 *   `gesture`, spread into its parameters.
 */
export namespace AutoMovieMotionHumanGestureEmblems {
  /*
   * The values the `palmsTogether` row of `HumanEmblem` fixes on `gesture`,
   * spread into its parameters. Palms together ahead of the chest, as a prayer
   * or a greeting (wai, gassho): the gesture's held meeting of the two palms.
   */
  export const EMBLEM_PALMS_TOGETHER: typeof HUMAN_GESTURE_EMBLEM_PALMS_TOGETHER =
    HUMAN_GESTURE_EMBLEM_PALMS_TOGETHER;

  /*
   * The values the `handsUp` row of `HumanEmblem` fixes on `gesture`, spread
   * into its parameters. Both hands raised in surrender.
   */
  export const EMBLEM_HANDS_UP: typeof HUMAN_GESTURE_EMBLEM_HANDS_UP =
    HUMAN_GESTURE_EMBLEM_HANDS_UP;

  /*
   * The values the `halt` row of `HumanEmblem` fixes on `gesture`, spread into
   * its parameters. A stop sign: the palm held out.
   */
  export const EMBLEM_HALT: typeof HUMAN_GESTURE_EMBLEM_HALT =
    HUMAN_GESTURE_EMBLEM_HALT;

  /*
   * The values the `comeHere` row of `HumanEmblem` fixes on `gesture`, spread
   * into its parameters. A summons: the beckoning hand.
   */
  export const EMBLEM_COME_HERE: typeof HUMAN_GESTURE_EMBLEM_COME_HERE =
    HUMAN_GESTURE_EMBLEM_COME_HERE;

  /*
   * The values the `dontKnow` row of `HumanEmblem` fixes on `gesture`, spread
   * into its parameters. "I do not know": the shrug with the palms turned up.
   */
  export const EMBLEM_DONT_KNOW: typeof HUMAN_GESTURE_EMBLEM_DONT_KNOW =
    HUMAN_GESTURE_EMBLEM_DONT_KNOW;

  /*
   * The values the `thumbsUp` row of `HumanEmblem` fixes on `gesture`, spread
   * into its parameters. A thumbs up: the fist held out before the shoulder,
   * turned a quarter in its palm's plane and then aimed so the straight thumb
   * itself stands up (it lies about 35 degrees off the knuckle line, so the
   * quarter turn alone left it 42 degrees off).
   */
  export const EMBLEM_THUMBS_UP: typeof HUMAN_GESTURE_EMBLEM_THUMBS_UP =
    HUMAN_GESTURE_EMBLEM_THUMBS_UP;

  /*
   * The values the `thumbsDown` row of `HumanEmblem` fixes on `gesture`, spread
   * into its parameters. A thumbs down: the fist ahead of the shoulder with the
   * forearm turned over and the elbow raised outward, aimed so the straight
   * thumb itself points down.
   */
  export const EMBLEM_THUMBS_DOWN: typeof HUMAN_GESTURE_EMBLEM_THUMBS_DOWN =
    HUMAN_GESTURE_EMBLEM_THUMBS_DOWN;

  /*
   * The values the `okSign` row of `HumanEmblem` fixes on `gesture`, spread
   * into its parameters. The OK sign: the forefinger and thumb in a ring, held
   * out (first pass, provisional attitude).
   */
  export const EMBLEM_OK_SIGN: typeof HUMAN_GESTURE_EMBLEM_OK_SIGN =
    HUMAN_GESTURE_EMBLEM_OK_SIGN;

  /*
   * The values the `victorySign` row of `HumanEmblem` fixes on `gesture`,
   * spread into its parameters. The V sign: forefinger and middle finger
   * spread, held out (first pass, provisional attitude).
   */
  export const EMBLEM_VICTORY_SIGN: typeof HUMAN_GESTURE_EMBLEM_VICTORY_SIGN =
    HUMAN_GESTURE_EMBLEM_VICTORY_SIGN;

  /*
   * The values the `crossedFingers` row of `HumanEmblem` fixes on `gesture`,
   * spread into its parameters. Crossed fingers, held out (first pass,
   * provisional attitude).
   */
  export const EMBLEM_CROSSED_FINGERS: typeof HUMAN_GESTURE_EMBLEM_CROSSED_FINGERS =
    HUMAN_GESTURE_EMBLEM_CROSSED_FINGERS;

  /*
   * The values the `countOne` row of `HumanEmblem` fixes on `gesture`, spread
   * into its parameters. Counting one on the fingers, from the forefinger on
   * (one convention; cultures differ).
   */
  export const EMBLEM_COUNT_ONE: typeof HUMAN_GESTURE_EMBLEM_COUNT_ONE =
    HUMAN_GESTURE_EMBLEM_COUNT_ONE;

  /*
   * The values the `countTwo` row of `HumanEmblem` fixes on `gesture`, spread
   * into its parameters. Counting two on the fingers.
   */
  export const EMBLEM_COUNT_TWO: typeof HUMAN_GESTURE_EMBLEM_COUNT_TWO =
    HUMAN_GESTURE_EMBLEM_COUNT_TWO;

  /*
   * The values the `countThree` row of `HumanEmblem` fixes on `gesture`, spread
   * into its parameters. Counting three on the fingers.
   */
  export const EMBLEM_COUNT_THREE: typeof HUMAN_GESTURE_EMBLEM_COUNT_THREE =
    HUMAN_GESTURE_EMBLEM_COUNT_THREE;

  /*
   * The values the `countFour` row of `HumanEmblem` fixes on `gesture`, spread
   * into its parameters. Counting four on the fingers.
   */
  export const EMBLEM_COUNT_FOUR: typeof HUMAN_GESTURE_EMBLEM_COUNT_FOUR =
    HUMAN_GESTURE_EMBLEM_COUNT_FOUR;

  /*
   * The values the `countFive` row of `HumanEmblem` fixes on `gesture`, spread
   * into its parameters. Counting five on the fingers: the open hand.
   */
  export const EMBLEM_COUNT_FIVE: typeof HUMAN_GESTURE_EMBLEM_COUNT_FIVE =
    HUMAN_GESTURE_EMBLEM_COUNT_FIVE;

  /*
   * The values the `shakeFist` row of `HumanEmblem` fixes on `gesture`, spread
   * into its parameters. A shaken fist: the raised fist swung from side to side
   * (first pass on the wave's stroke, provisional).
   */
  export const EMBLEM_SHAKE_FIST: typeof HUMAN_GESTURE_EMBLEM_SHAKE_FIST =
    HUMAN_GESTURE_EMBLEM_SHAKE_FIST;

  /*
   * The values the `fingerSnap` row of `HumanEmblem` fixes on `gesture`, spread
   * into its parameters. The hand set for a finger snap: the middle fingertip
   * on the thumb's, held out (first pass: the snap's release is not moved).
   */
  export const EMBLEM_FINGER_SNAP: typeof HUMAN_GESTURE_EMBLEM_FINGER_SNAP =
    HUMAN_GESTURE_EMBLEM_FINGER_SNAP;

  /*
   * The values the `airQuotes` row of `HumanEmblem` fixes on `gesture`, spread
   * into its parameters. Air quotes: both hands raised with two fingers hooked
   * (first pass on the raised hands of a cheer; the fingers do not flex twice
   * yet).
   */
  export const EMBLEM_AIR_QUOTES: typeof HUMAN_GESTURE_EMBLEM_AIR_QUOTES =
    HUMAN_GESTURE_EMBLEM_AIR_QUOTES;
}
