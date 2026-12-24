import type { IAutoMovieGeometryKernelError } from "@automovie/geometry";
import type {
  IAutoMoviePhysicalProfile,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { simulateDeck } from "../../internal/dynamics/simulateDeck";

/** Coupled fixed and released single-segment props. */
export namespace AutoMoviePhysicsDeck {
  export interface IBody {
    /** Seconds after the first release, on the 120 Hz deck clock. */
    readonly delay?: number;
    readonly from: IAutoMovieRigidTransform;
    readonly profile: IAutoMoviePhysicalProfile;
    readonly fixed: boolean;
    readonly velocity: IAutoMovieVector3;
    readonly spin: IAutoMovieVector3;
  }
  export interface ITrack {
    readonly frames: IAutoMovieRigidTransform[];
    readonly contacts: { index: number; time: number }[];
  }
  export interface IHistory {
    readonly rate: number;
    readonly tracks: readonly ITrack[];
  }
  /** Return body histories relative to the first release, or a physical refusal. */
  export function solve(
    rows: readonly IBody[], floor: number, duration: number,
  ): IAutoMovieResult<IHistory, IAutoMovieGeometryKernelError<"deck">, null> {
    try {
      return { success: true, value: simulateDeck(rows, floor, duration) };
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      return {
        success: false,
        value: null,
        errors: [
          {
            domain: "constraint",
            kind: "physics",
            severity: "error",
            cause: "deck",
            axis: "bodies",
            path: "$input.bodies",
            value: rows.length,
            feasible: null,
            reason: error.message,
            expected: "a rigid deck on whole 120 Hz intervals",
            fix: "Check profile dimensions, material coefficients and release times.",
          },
        ],
      };
    }
  }
}
