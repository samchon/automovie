import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The fixed bodies, poses and line used to measure available staged travel. */
export interface IStrikingClearanceProps {
  /**
   * The striker's body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The striker's posed bones, world frame.
   */
  bones: IAutoMovieResolvedBones;

  /**
   * The other person's body.
   */
  other: IAutoMovieMotionHumanBody;

  /**
   * The other person's posed bones, world frame.
   */
  others: IAutoMovieResolvedBones;

  /**
   * The horizontal unit line the striker travels along.
   */
  line: IAutoMovieVector3;

  /**
   * The farthest travel asked, metres; positive.
   */
  limit: number;
}
