import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IFreeFlightInertiaSample } from "./IFreeFlightInertiaSample";

/** A body that turns in the air by its angular momentum alone. */
export interface IFreeFlightTurnProps {
  /**
   * The release, the touchdown and the instants between them where the declared
   * shape starts or stops changing, ascending seconds.
   */
  readonly knots: readonly number[];

  /**
   * The body's mass in its declared shape at a second.
   *
   * @param second A second within the first and the last knot.
   */
  shape(second: number): IFreeFlightInertiaSample;

  /** What the flight has turned through at its end, about the entered body's axes. */
  readonly turn:
    | {
        /** Whole or partial turns that keep their count. */
        readonly type: "count";

        /** The axis somersaulted about: side to side, or front to back. */
        readonly axis: "transverse" | "sagittal";

        /** Somersaults about that axis. */
        readonly somersaults: number;

        /** Twists about the long axis. */
        readonly twists: number;
      }
    | {
        /** An attitude reached by the shortest turn. */
        readonly type: "attitude";

        /** The body's final attitude, relative to its attitude at release. */
        readonly rotation: IAutoMovieQuaternion;
      };
}
