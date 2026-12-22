import type { IAutoMovieVector3 } from "@automovie/interface";

/** Discriminated result of resolving the Instantaneous Capture Point. */
export type ICapturePointResult =
  | {
      readonly success: true;
      readonly value: {
        /** Extrapolated centre of mass projected onto the support plane (`y = floor`), metres. */
        readonly capturePoint: IAutoMovieVector3;
        /** Linear inverted pendulum natural frequency `sqrt(g / L)`, rad/s. */
        readonly frequency: number;
        /** Positive pendulum length `L` used, metres. */
        readonly pendulumLength: number;
      };
    }
  | {
      readonly success: false;
      readonly termination: "invalidInput" | "nonfinite";
      readonly reason: string;
    };
