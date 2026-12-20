import type { IAutoMoviePhysicalProfile, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import { simulateDeck } from "../../internal/dynamics/simulateDeck";

/** Coupled fixed and released single-segment props. */
export namespace AutoMoviePhysicsDeck {
  export interface IBody {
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
  /** Times are relative to release. Invalid or unrepresentable decks throw RangeError. */
  export const solve = simulateDeck;
}
