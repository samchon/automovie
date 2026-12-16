import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanReachSample } from "./IHumanReachSample";

/** A goal's effector frame read at a second, with the effector's own turn in it. */
export type HumanReachEffectorFrame = IHumanReachSample<IAutoMovieRigidTransform> & {
  /**
   * The effector's own turn within the goal's frame (the target composed with
   * the goal's offset): a body socket's quarter turn
   * (`humanReachSocketTurn`), then a contact's half turn. A step stated in
   * the goal's frame, as a trace's path is, is carried by the effector frame
   * less this turn. None when the effector frame is the goal's frame.
   */
  readonly face?: IAutoMovieQuaternion;
};
