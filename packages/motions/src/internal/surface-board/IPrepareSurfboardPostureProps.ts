import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieRigidTransform,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
  AutoMovieHumanoidBone,
} from "@automovie/interface";
import type { ISurfaceBoardDeck } from "./ISurfaceBoardDeck";
import type { SURFBOARD_PHASES } from "./SURFBOARD_PHASES";

/**
 * What a surfboard phrase stages its posture from.
 */
export interface IPrepareSurfboardPostureProps {
  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The board's deck.
   */
  board: ISurfaceBoardDeck;

  /**
   * The phrase's end, seconds from its start.
   */
  end: number;

  /**
   * The board's frame at a ratio of the phrase.
   * Parameter ratio: The ratio.
   * Returns: The frame.
   */
  at: (ratio: number) => IAutoMovieRigidTransform;

  /**
   * The phase shares (`SURFBOARD_PHASES`).
   */
  phases: typeof SURFBOARD_PHASES;

  /**
   * The lead foot.
   */
  lead: AutoMovieHumanSide;

  /**
   * The share the first foot takes the deck at.
   */
  firstFoot: number;

  /**
   * The entry posture.
   */
  start: IAutoMovieMotionHumanPosture;

  /**
   * The prone paddling posture.
   */
  pronePose: IAutoMovieMotionHumanPosture;

  /**
   * The prone posture's bones.
   */
  proneBones: IAutoMovieResolvedBones;

  /**
   * The prone hips' height over the sternum, metres.
   */
  proneHeight: number;

  /**
   * The inverse of the prone heading.
   */
  inverseProne: IAutoMovieQuaternion;

  /**
   * The entry hips, world metres.
   */
  entryHip: IAutoMovieVector3;

  /**
   * The joints the mount blends.
   */
  entryJoints: readonly AutoMovieHumanoidBone[];

  /**
   * The rest hips' offset from the root.
   */
  hips: IAutoMovieVector3;

  /**
   * The leg's length, metres.
   */
  leg: number;

  /**
   * The prone site on the deck.
   */
  prone: IAutoMovieVector3;

  /**
   * The front stance site on the deck.
   */
  front: IAutoMovieVector3;

  /**
   * The rear stance site on the deck.
   */
  rear: IAutoMovieVector3;

  /**
   * The middle of the stance sites.
   */
  stanceMid: IAutoMovieVector3;

  /**
   * The left palm's site on the deck.
   */
  leftPalm: IAutoMovieVector3;

  /**
   * The right palm's site on the deck.
   */
  rightPalm: IAutoMovieVector3;
}
