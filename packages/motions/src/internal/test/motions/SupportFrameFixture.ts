import type { IAutoMovieMotionHumanEntryState, IAutoMovieQuaternion } from "@automovie/interface";

/** A level rotation and a prop plant shared by the support frame suites. */
export namespace SupportFrameFixture {
  /** The identity rotation. */
  export const LEVEL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

  /** A left foot planted on a prop. */
  export function standingOn(subject: string): IAutoMovieMotionHumanEntryState.ISupport {
    return { part: "leftFoot", kind: "plant", support: { kind: "prop", subject } };
  }
}
