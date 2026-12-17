import type {
  IAutoMovieMotionHumanThrowObjectForm,
  IAutoMovieVector3,
} from "@automovie/interface";

/** How one style of one-handed throw leaves the hand. */
export interface IThrowStyle {
  /**
   * The wrist at the release from the entered shoulder, arm lengths, with +X out
   * to the throwing side.
   */
  wrist: IAutoMovieVector3;

  /** The release angle above the horizontal, degrees. */
  elevation: number;

  /** The largest miss of that angle, degrees. */
  bound: number;

  /** Seconds from entry to release for an elite thrower. */
  deliver: number;
}

/**
 * The release place, angle and wind-up of each style (provisional: screen
 * blocking, missing measured release landmarks of planted one-handed throws).
 */
export const THROW_STYLES: Readonly<
  Record<IAutoMovieMotionHumanThrowObjectForm.Style, IThrowStyle>
> = {
  overarm: {
    wrist: { x: 0.41, y: 0.25, z: 0.44 },
    elevation: 20,
    bound: 10,
    deliver: 0.65,
  },
  underarm: {
    wrist: { x: 0.27, y: -0.68, z: 0.36 },
    elevation: 40,
    bound: 12,
    deliver: 0.6,
  },
  toss: {
    wrist: { x: 0.23, y: -0.39, z: 0.42 },
    elevation: 50,
    bound: 12,
    deliver: 0.5,
  },
  rugby: {
    wrist: { x: 0.32, y: -0.18, z: 0.44 },
    elevation: 18,
    bound: 10,
    deliver: 0.3,
  },
  gridironPass: {
    wrist: { x: 0.38, y: 0.28, z: 0.44 },
    elevation: 17,
    bound: 10,
    deliver: 0.45,
  },
  gridironSnap: {
    wrist: { x: 0.22, y: -0.58, z: 0.34 },
    elevation: 22,
    bound: 12,
    deliver: 0.24,
  },
  windmill: {
    wrist: { x: 0.28, y: -0.62, z: 0.38 },
    elevation: 2,
    bound: 10,
    deliver: 0.64,
  },
  cricket: {
    wrist: { x: 0.34, y: 0.34, z: 0.42 },
    elevation: -4,
    bound: 10,
    deliver: 0.42,
  },
  bowling: {
    wrist: { x: 0.26, y: -0.7, z: 0.4 },
    elevation: -1,
    bound: 8,
    deliver: 0.58,
  },
};
