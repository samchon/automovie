import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * The record of `IKindProps`'s site.
 */
export type IHandoverMeetingKindProps = {
  giver: AutoMovieHumanSide;
  receiver: AutoMovieHumanSide;
  prop: IAutoMovieMotionHumanProp;
  frame: IAutoMovieRigidTransform;
  handle: string;
  exchange: number;
};
