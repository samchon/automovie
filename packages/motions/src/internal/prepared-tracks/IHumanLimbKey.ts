import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

/** An end-effector goal and the entry pose from which one limb key is fitted. */
export interface IHumanLimbKey {
  /** Whether the hand rests here, passes through or arrives at `velocity`. */
  type: "stop" | "pass" | "velocity";

  /** Action seconds. */
  time: number;

  /** The goal in the input's frame, its rotation the hand's or foot's. */
  goal: IAutoMovieHumanLimbGoal & { rotation: IAutoMovieQuaternion };

  /** A knee or shin goal can leave the ankle turn to the fit. */
  freeAnkle?: true;

  /** Fraction from knee to ankle on an automatically oriented material goal. */
  shinShare?: number;

  /** Retain the fitted wrist that holds this material contact. */
  retainFittedWrist?: true;

  /** The wrist may turn to keep a link's contact point on its moving frame. */
  refineContact?: true;

  /** Maximum distance in metres from the held point during wrist refinement. */
  contactTolerance?: number;

  /** The grasp owning this key requires the assigned wrist frame. */
  fixedWrist?: true;

  /** A velocity key's rate arriving, metres per second in the goal's frame. */
  velocity?: IAutoMovieVector3;

  /** A velocity key's rate leaving; `velocity` when absent. */
  after?: IAutoMovieVector3;

  /** The body's pose at the key before the limb is fitted: its entry state. */
  pose: IAutoMoviePose;

  /** A verified swivel and twist, with the placed wrist in key coordinates. */
  fitted?: Pick<IAutoMovieSwivelSeed, "swivel" | "twist"> & {
    wrist?: IAutoMovieRigidTransform;
    /** Displayed knee in the same coordinates as the fitted ankle. */
    knee?: IAutoMovieVector3;
    wristAngles?: IAutoMovieVector3;
  };

  /** The input's world frame at the key; required with an input. */
  frame?: IAutoMovieRigidTransform;

  /** The arms already placed at the key, whose room the limb keeps. */
  placed?: readonly AutoMovieHumanSide[];
}
