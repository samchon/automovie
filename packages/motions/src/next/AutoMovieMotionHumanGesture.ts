import { AutoMovieMotionHumanGestureBeats } from "./internal/AutoMovieMotionHumanGestureBeats";
import { AutoMovieMotionHumanGestureEmblems } from "./internal/AutoMovieMotionHumanGestureEmblems";
import { AutoMovieMotionHumanGestureLaws } from "./internal/AutoMovieMotionHumanGestureLaws";
import { AutoMovieMotionHumanGesturePhrases } from "./internal/AutoMovieMotionHumanGesturePhrases";
import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanArmPhrase,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * Gestures of the hands and arms: emblems, beats and pointing, as arm phrases.
 *
 * The family carries its fixed-parameter gestures as presets, data on
 * `AutoMovieMotionHumanGesture`: the beats and body gestures `WAVE`,
 * `RAISE_HAND`, `CHEER`, `STOP_PALM`, `POINT`, `PALMS_UP`, `BECKON`, `CLAP`,
 * `RUB_HANDS`, `PALMS_TOGETHER`, `THUMBS_DOWN`, `TOUCH_FACE`, `PUSH_GLASSES`,
 * `SCRATCH_HEAD`, `SHRUG`, `NOD`, `SHAKE_HEAD`, `BOW`, `CHIN_LIFT`,
 * `SQUARE_SHOULDERS` and `SLUMP`, read by the rows of `HumanGestureRows`; the
 * emblems `EMBLEM_PALMS_TOGETHER`, `EMBLEM_HANDS_UP`, `EMBLEM_HALT`,
 * `EMBLEM_COME_HERE`, `EMBLEM_DONT_KNOW`, `EMBLEM_THUMBS_UP`,
 * `EMBLEM_THUMBS_DOWN`, `EMBLEM_OK_SIGN`, `EMBLEM_VICTORY_SIGN`,
 * `EMBLEM_CROSSED_FINGERS`, `EMBLEM_COUNT_ONE` to `EMBLEM_COUNT_FIVE`,
 * `EMBLEM_SHAKE_FIST`, `EMBLEM_FINGER_SNAP` and `EMBLEM_AIR_QUOTES`, read by
 * the rows of `HumanEmblem`; and the arm phrases `PHRASE_*`
 * (`PHRASE_WAVE_HAND`, `PHRASE_POINT_AT`, `PHRASE_TAP_ON`, `PHRASE_FOLD_ARMS`,
 * `PHRASE_HAND_ON_HIP`, `PHRASE_PHONE_TO_EAR` and the rest of that group), read
 * by the rows of `HumanUpperRows`. A preset adds no method and is spread into
 * the parameters of `gesture` or `armPhrase`; each row and its preset share one
 * value.
 *
 * Laws and helpers, each the shipped function under the family name:
 *
 * - `gesture`: A communicative gesture while standing: the hand, head or trunk
 *   moves through Kendon's phases (Kendon 1980; McNeill 1992, Hand and Mind):
 *   preparation from rest to the stroke's start, the stroke that carries the
 *   meaning, an optional post-stroke hold, and retraction to rest.
 * - `armPhrase`: One arm phrase on a target: the hand visits a place, strokes
 *   along a path or oscillates about a pose, on the standard instants of a
 *   phrase (Kendon 1980's preparation, stroke, hold and retraction as BML's
 *   `ready`, `strokeStart`, `stroke`, `strokeEnd` and `relax`).
 * - `handGoals`: Arm goals that put hand surfaces on their points, the contact
 *   first and the hand's turn as close as the arm allows.
 *
 * Presets, named parameter values spread into a law's parameters beside the
 * hold; a preset adds no method, each documented on its group:
 * `AutoMovieMotionHumanGestureBeats` (the beats and body gestures read by the
 * rows of `HumanGestureRows`), `AutoMovieMotionHumanGestureEmblems` (the
 * emblems read by the rows of `HumanEmblem`) and
 * `AutoMovieMotionHumanGesturePhrases` (the arm phrases read by the rows of
 * `HumanUpperRows`).
 *
 * A member here is the shipped law, preset or row itself, typed by its public
 * contract and never wrapped, so its parameters, units, frames and refusals are
 * those its own comment states. The family's shared model and each law's
 * parameters are declared by {@link IAutoMovieMotionHumanGesture} in
 * `@automovie/interface`.
 */
export namespace AutoMovieMotionHumanGesture {
  /**
   * A communicative gesture of the hand, head or trunk through Kendon's phases
   * (Kendon 1980): preparation from rest, the stroke that carries the meaning,
   * an optional hold and the retraction to rest. It is the law behind the
   * chain's `gesture`.
   *
   * The feet stay planted. Performed over a walk, a seat or a ride with `over`,
   * the gesture moves only the parts it needs.
   */
  export const gesture: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanGesture.IParams> =
    AutoMovieMotionHumanGestureLaws.gesture;

  /**
   * One arm phrase on a target: the hand visits a place, strokes along a path
   * or oscillates about a pose, on the phrase instants `ready`, `strokeStart`,
   * `stroke`, `strokeEnd` and `relax`. A wave, a tap, a hand resting on the hip
   * and a wipe across a table are each this law with its phrase, target and
   * hand fixed (see `UpperRows`).
   */
  export const armPhrase: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanArmPhrase.IParams> =
    AutoMovieMotionHumanGestureLaws.armPhrase;

  /**
   * Arm goals that put hand surfaces on their points: the contact comes first,
   * and the hand's turn comes as close to the asked rotation as the arm
   * allows.
   */
  export const handGoals: (
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    requests: readonly IAutoMovieMotionHumanArmTarget.ISided[],
  ) => IAutoMovieMotionHumanPosture = AutoMovieMotionHumanGestureLaws.handGoals;

  /** The `gestureWave` row of `HumanGestureRows`, as a preset. */
  export const WAVE: IAutoMovieMotionHumanGesture.IGestureKindPreset =
    AutoMovieMotionHumanGestureBeats.WAVE;

  /** The `gestureRaiseHand` row of `HumanGestureRows`, as a preset. */
  export const RAISE_HAND: IAutoMovieMotionHumanGesture.IGestureKindPreset =
    AutoMovieMotionHumanGestureBeats.RAISE_HAND;

  /** The `gestureCheer` row of `HumanGestureRows`, as a preset. */
  export const CHEER: IAutoMovieMotionHumanGesture.IGestureKindPreset =
    AutoMovieMotionHumanGestureBeats.CHEER;

  /** The `gestureStopPalm` row of `HumanGestureRows`, as a preset. */
  export const STOP_PALM: IAutoMovieMotionHumanGesture.IGestureKindPreset =
    AutoMovieMotionHumanGestureBeats.STOP_PALM;

  /** The `gesturePoint` row of `HumanGestureRows`, as a preset. */
  export const POINT: IAutoMovieMotionHumanGesture.IGestureKindPreset =
    AutoMovieMotionHumanGestureBeats.POINT;

  /** The `gesturePalmsUp` row of `HumanGestureRows`, as a preset. */
  export const PALMS_UP: IAutoMovieMotionHumanGesture.IGestureKindPreset =
    AutoMovieMotionHumanGestureBeats.PALMS_UP;

  /** The `gestureBeckon` row of `HumanGestureRows`, as a preset. */
  export const BECKON: IAutoMovieMotionHumanGesture.IGestureKindPreset =
    AutoMovieMotionHumanGestureBeats.BECKON;

  /** The `gestureClap` row of `HumanGestureRows`, as a preset. */
  export const CLAP: IAutoMovieMotionHumanGesture.IGestureKindPreset =
    AutoMovieMotionHumanGestureBeats.CLAP;

  /** The `gestureRubHands` row of `HumanGestureRows`, as a preset. */
  export const RUB_HANDS: IAutoMovieMotionHumanGesture.IGestureKindPreset =
    AutoMovieMotionHumanGestureBeats.RUB_HANDS;

  /** The `gesturePalmsTogether` row of `HumanGestureRows`, as a preset. */
  export const PALMS_TOGETHER: IAutoMovieMotionHumanGesture.IGestureKindPreset =
    AutoMovieMotionHumanGestureBeats.PALMS_TOGETHER;

  /** The `gestureThumbsDown` row of `HumanGestureRows`, as a preset. */
  export const THUMBS_DOWN: IAutoMovieMotionHumanGesture.IGestureKindPreset =
    AutoMovieMotionHumanGestureBeats.THUMBS_DOWN;

  /** The `gestureTouchFace` row of `HumanGestureRows`, as a preset. */
  export const TOUCH_FACE: IAutoMovieMotionHumanGesture.IGestureKindPreset =
    AutoMovieMotionHumanGestureBeats.TOUCH_FACE;

  /** The `gesturePushGlasses` row of `HumanGestureRows`, as a preset. */
  export const PUSH_GLASSES: IAutoMovieMotionHumanGesture.IGestureKindPreset =
    AutoMovieMotionHumanGestureBeats.PUSH_GLASSES;

  /** The `gestureScratchHead` row of `HumanGestureRows`, as a preset. */
  export const SCRATCH_HEAD: IAutoMovieMotionHumanGesture.IGestureKindPreset =
    AutoMovieMotionHumanGestureBeats.SCRATCH_HEAD;

  /** The `gestureShrug` row of `HumanGestureRows`, as a preset. */
  export const SHRUG: IAutoMovieMotionHumanGesture.IGestureKindPreset =
    AutoMovieMotionHumanGestureBeats.SHRUG;

  /** The `gestureNod` row of `HumanGestureRows`, as a preset. */
  export const NOD: IAutoMovieMotionHumanGesture.IGestureKindPreset =
    AutoMovieMotionHumanGestureBeats.NOD;

  /** The `gestureShakeHead` row of `HumanGestureRows`, as a preset. */
  export const SHAKE_HEAD: IAutoMovieMotionHumanGesture.IGestureKindPreset =
    AutoMovieMotionHumanGestureBeats.SHAKE_HEAD;

  /** The `gestureBow` row of `HumanGestureRows`, as a preset. */
  export const BOW: IAutoMovieMotionHumanGesture.IGestureKindPreset =
    AutoMovieMotionHumanGestureBeats.BOW;

  /** The `gestureChinLift` row of `HumanGestureRows`, as a preset. */
  export const CHIN_LIFT: IAutoMovieMotionHumanGesture.IGestureKindPreset =
    AutoMovieMotionHumanGestureBeats.CHIN_LIFT;

  /** The `gestureSquareShoulders` row of `HumanGestureRows`, as a preset. */
  export const SQUARE_SHOULDERS: IAutoMovieMotionHumanGesture.IGestureKindPreset =
    AutoMovieMotionHumanGestureBeats.SQUARE_SHOULDERS;

  /** The `gestureSlump` row of `HumanGestureRows`, as a preset. */
  export const SLUMP: IAutoMovieMotionHumanGesture.IGestureKindPreset =
    AutoMovieMotionHumanGestureBeats.SLUMP;

  /** The `palmsTogether` row of `HumanEmblem`, as a preset. */
  export const EMBLEM_PALMS_TOGETHER: IAutoMovieMotionHumanGesture.IGestureKindPreset =
    AutoMovieMotionHumanGestureEmblems.EMBLEM_PALMS_TOGETHER;

  /** The `handsUp` row of `HumanEmblem`, as a preset. */
  export const EMBLEM_HANDS_UP: IAutoMovieMotionHumanGesture.IGestureKindPreset =
    AutoMovieMotionHumanGestureEmblems.EMBLEM_HANDS_UP;

  /** The `halt` row of `HumanEmblem`, as a preset. */
  export const EMBLEM_HALT: IAutoMovieMotionHumanGesture.IGestureKindPreset =
    AutoMovieMotionHumanGestureEmblems.EMBLEM_HALT;

  /** The `comeHere` row of `HumanEmblem`, as a preset. */
  export const EMBLEM_COME_HERE: IAutoMovieMotionHumanGesture.IGestureKindPreset =
    AutoMovieMotionHumanGestureEmblems.EMBLEM_COME_HERE;

  /** The `dontKnow` row of `HumanEmblem`, as a preset. */
  export const EMBLEM_DONT_KNOW: IAutoMovieMotionHumanGesture.IGestureKindPreset =
    AutoMovieMotionHumanGestureEmblems.EMBLEM_DONT_KNOW;

  /** The `thumbsUp` row of `HumanEmblem`, as a preset. */
  export const EMBLEM_THUMBS_UP: IAutoMovieMotionHumanGesture.IGestureKindShapeTurnAimPreset =
    AutoMovieMotionHumanGestureEmblems.EMBLEM_THUMBS_UP;

  /** The `thumbsDown` row of `HumanEmblem`, as a preset. */
  export const EMBLEM_THUMBS_DOWN: IAutoMovieMotionHumanGesture.IGestureKindShapeAimPreset =
    AutoMovieMotionHumanGestureEmblems.EMBLEM_THUMBS_DOWN;

  /** The `okSign` row of `HumanEmblem`, as a preset. */
  export const EMBLEM_OK_SIGN: IAutoMovieMotionHumanGesture.IGestureKindShapePreset =
    AutoMovieMotionHumanGestureEmblems.EMBLEM_OK_SIGN;

  /** The `victorySign` row of `HumanEmblem`, as a preset. */
  export const EMBLEM_VICTORY_SIGN: IAutoMovieMotionHumanGesture.IGestureKindShapePreset =
    AutoMovieMotionHumanGestureEmblems.EMBLEM_VICTORY_SIGN;

  /** The `crossedFingers` row of `HumanEmblem`, as a preset. */
  export const EMBLEM_CROSSED_FINGERS: IAutoMovieMotionHumanGesture.IGestureKindShapePreset =
    AutoMovieMotionHumanGestureEmblems.EMBLEM_CROSSED_FINGERS;

  /** The `countOne` row of `HumanEmblem`, as a preset. */
  export const EMBLEM_COUNT_ONE: IAutoMovieMotionHumanGesture.IGestureKindShapePreset =
    AutoMovieMotionHumanGestureEmblems.EMBLEM_COUNT_ONE;

  /** The `countTwo` row of `HumanEmblem`, as a preset. */
  export const EMBLEM_COUNT_TWO: IAutoMovieMotionHumanGesture.IGestureKindShapePreset =
    AutoMovieMotionHumanGestureEmblems.EMBLEM_COUNT_TWO;

  /** The `countThree` row of `HumanEmblem`, as a preset. */
  export const EMBLEM_COUNT_THREE: IAutoMovieMotionHumanGesture.IGestureKindShapePreset =
    AutoMovieMotionHumanGestureEmblems.EMBLEM_COUNT_THREE;

  /** The `countFour` row of `HumanEmblem`, as a preset. */
  export const EMBLEM_COUNT_FOUR: IAutoMovieMotionHumanGesture.IGestureKindShapePreset =
    AutoMovieMotionHumanGestureEmblems.EMBLEM_COUNT_FOUR;

  /** The `countFive` row of `HumanEmblem`, as a preset. */
  export const EMBLEM_COUNT_FIVE: IAutoMovieMotionHumanGesture.IGestureKindShapePreset =
    AutoMovieMotionHumanGestureEmblems.EMBLEM_COUNT_FIVE;

  /** The `shakeFist` row of `HumanEmblem`, as a preset. */
  export const EMBLEM_SHAKE_FIST: IAutoMovieMotionHumanGesture.IGestureKindShapePreset =
    AutoMovieMotionHumanGestureEmblems.EMBLEM_SHAKE_FIST;

  /** The `fingerSnap` row of `HumanEmblem`, as a preset. */
  export const EMBLEM_FINGER_SNAP: IAutoMovieMotionHumanGesture.IGestureKindShapePreset =
    AutoMovieMotionHumanGestureEmblems.EMBLEM_FINGER_SNAP;

  /** The `airQuotes` row of `HumanEmblem`, as a preset. */
  export const EMBLEM_AIR_QUOTES: IAutoMovieMotionHumanGesture.IGestureKindShapePreset =
    AutoMovieMotionHumanGestureEmblems.EMBLEM_AIR_QUOTES;

  /** The `waveHand` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_WAVE_HAND: IAutoMovieMotionHumanGesture.IArmPhrasePhraseTargetMirrorOffsetSwingCountFacingPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_WAVE_HAND;

  /** The `raiseHandHigh` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_RAISE_HAND_HIGH: IAutoMovieMotionHumanGesture.IArmPhrasePhraseTargetMirrorOffsetFacingHoldPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_RAISE_HAND_HIGH;

  /** The `stopHand` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_STOP_HAND: IAutoMovieMotionHumanGesture.IArmPhrasePhraseTargetMirrorOffsetFacingHoldPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_STOP_HAND;

  /** The `pointAt` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_POINT_AT: IAutoMovieMotionHumanGesture.IArmPhrasePhraseSurfaceShapeHoldPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_POINT_AT;

  /** The `tapOn` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_TAP_ON: IAutoMovieMotionHumanGesture.IArmPhrasePhraseSurfaceShapeHoldPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_TAP_ON;

  /** The `pressOn` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_PRESS_ON: IAutoMovieMotionHumanGesture.IArmPhrasePhraseSurfaceShapeHoldPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_PRESS_ON;

  /** The `rubOn` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_RUB_ON: IAutoMovieMotionHumanGesture.IArmPhrasePhraseSurfaceShapeSwingCountPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_RUB_ON;

  /** The `strokeDown` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_STROKE_DOWN: IAutoMovieMotionHumanGesture.IArmPhrasePhraseSurfaceShapeFromPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_STROKE_DOWN;

  /** The `handOnHip` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_HAND_ON_HIP: IAutoMovieMotionHumanGesture.IArmPhrasePhraseTargetMirrorSurfaceShapeHoldPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_HAND_ON_HIP;

  /** The `chinOnFist` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_CHIN_ON_FIST: IAutoMovieMotionHumanGesture.IArmPhrasePhraseTargetSurfaceShapeHoldPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_CHIN_ON_FIST;

  /** The `wipeMouthAcross` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_WIPE_MOUTH_ACROSS: IAutoMovieMotionHumanGesture.IArmPhrasePhraseTargetSurfaceShapeFromPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_WIPE_MOUTH_ACROSS;

  /** The `wipeAcross` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_WIPE_ACROSS: IAutoMovieMotionHumanGesture.IArmPhrasePhraseSurfaceShapeSwingCountPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_WIPE_ACROSS;

  /** The `hammerStrokes` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_HAMMER_STROKES: IAutoMovieMotionHumanGesture.IArmPhrasePhraseSurfaceShapeSwingCountPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_HAMMER_STROKES;

  /** The `sawStrokes` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_SAW_STROKES: IAutoMovieMotionHumanGesture.IArmPhrasePhraseSurfaceShapeSwingCountPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_SAW_STROKES;

  /** The `stirStrokes` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_STIR_STROKES: IAutoMovieMotionHumanGesture.IArmPhrasePhraseSurfaceShapeSwingCountPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_STIR_STROKES;

  /** The `hatOnHead` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_HAT_ON_HEAD: IAutoMovieMotionHumanGesture.IArmPhrasePhraseTargetSurfaceShapeHoldPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_HAT_ON_HEAD;

  /** The `palmUp` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_PALM_UP: IAutoMovieMotionHumanGesture.IArmPhrasePhraseTargetMirrorOffsetFacingHoldPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_PALM_UP;

  /** The `glassesUp` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_GLASSES_UP: IAutoMovieMotionHumanGesture.IArmPhrasePhraseTargetSurfaceShapeHoldPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_GLASSES_UP;

  /** The `headScratch` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_HEAD_SCRATCH: IAutoMovieMotionHumanGesture.IArmPhrasePhraseTargetSurfaceShapeSwingCountPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_HEAD_SCRATCH;

  /** The `cheekInHand` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_CHEEK_IN_HAND: IAutoMovieMotionHumanGesture.IArmPhrasePhraseTargetMirrorSurfaceShapeHoldPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_CHEEK_IN_HAND;

  /** The `handInPocket` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_HAND_IN_POCKET: IAutoMovieMotionHumanGesture.IArmPhrasePhraseTargetMirrorSurfaceShapeHoldPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_HAND_IN_POCKET;

  /** The `handBehindHead` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_HAND_BEHIND_HEAD: IAutoMovieMotionHumanGesture.IArmPhrasePhraseTargetSurfaceShapeHoldPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_HAND_BEHIND_HEAD;

  /** The `phoneToEar` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_PHONE_TO_EAR: IAutoMovieMotionHumanGesture.IArmPhrasePhraseTargetMirrorSurfaceShapeHoldPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_PHONE_TO_EAR;

  /** The `teethBrushing` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_TEETH_BRUSHING: IAutoMovieMotionHumanGesture.IArmPhrasePhraseTargetSurfaceShapeSwingCountPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_TEETH_BRUSHING;

  /** The `hairCombing` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_HAIR_COMBING: IAutoMovieMotionHumanGesture.IArmPhrasePhraseTargetSurfaceShapeFromPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_HAIR_COMBING;

  /** The `clapHands` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_CLAP_HANDS: IAutoMovieMotionHumanGesture.IArmPhrasePhraseHandTargetOffsetSwingCountFacingPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_CLAP_HANDS;

  /** The `rubPalms` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_RUB_PALMS: IAutoMovieMotionHumanGesture.IArmPhrasePhraseHandTargetOffsetSwingCountFacingPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_RUB_PALMS;

  /** The `handsTogetherFront` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_HANDS_TOGETHER_FRONT: IAutoMovieMotionHumanGesture.IArmPhrasePhraseHandTargetOffsetFacingHoldPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_HANDS_TOGETHER_FRONT;

  /** The `cheerHands` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_CHEER_HANDS: IAutoMovieMotionHumanGesture.IArmPhrasePhraseHandTargetOffsetFacingHoldPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_CHEER_HANDS;

  /** The `beckonHand` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_BECKON_HAND: IAutoMovieMotionHumanGesture.IArmPhrasePhraseTargetMirrorOffsetSwingCountFacingPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_BECKON_HAND;

  /** The `foldArms` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_FOLD_ARMS: IAutoMovieMotionHumanGesture.IArmPhrasePhraseHandTargetOffsetShapeFacingHoldPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_FOLD_ARMS;

  /** The `handsClaspedBehind` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_HANDS_CLASPED_BEHIND: IAutoMovieMotionHumanGesture.IArmPhrasePhraseHandTargetOffsetFacingHoldPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_HANDS_CLASPED_BEHIND;

  /** The `armAtSide` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_ARM_AT_SIDE: IAutoMovieMotionHumanGesture.IArmPhrasePhraseTargetMirrorOffsetShapeFacingHoldPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_ARM_AT_SIDE;

  /** The `patOn` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_PAT_ON: IAutoMovieMotionHumanGesture.IArmPhrasePhraseSurfaceShapeSwingCountPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_PAT_ON;

  /** The `squeezeOn` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_SQUEEZE_ON: IAutoMovieMotionHumanGesture.IArmPhrasePhraseSurfaceShapeHoldPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_SQUEEZE_ON;

  /** The `holdOn` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_HOLD_ON: IAutoMovieMotionHumanGesture.IArmPhrasePhraseSurfaceShapeHoldPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_HOLD_ON;

  /** The `drinkFrom` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_DRINK_FROM: IAutoMovieMotionHumanGesture.IArmPhrasePhraseTargetSurfaceShapePointHoldPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_DRINK_FROM;

  /** The `eatWith` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_EAT_WITH: IAutoMovieMotionHumanGesture.IArmPhrasePhraseTargetSurfaceShapeHoldPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_EAT_WITH;

  /** The `scratchOn` row of `HumanUpperRows`, as a preset. */
  export const PHRASE_SCRATCH_ON: IAutoMovieMotionHumanGesture.IArmPhrasePhraseSurfaceShapeSwingCountPreset =
    AutoMovieMotionHumanGesturePhrases.PHRASE_SCRATCH_ON;

  /**
   * Emblems: gestures with a fixed meaning, such as a salute or a hand on the
   * heart, as laws to register in the performance's `laws` or to give typed
   * methods with `AutoMovieMotionHumanChain.extend`.
   */
  export import Emblem = AutoMovieMotionHumanGestureLaws.HumanEmblem;
}
