import type { IAutoMoviePhysicsClearCast } from "./IAutoMoviePhysicsClearCast";
import type { IAutoMoviePhysicsHit } from "./IAutoMoviePhysicsHit";
import type { IAutoMoviePhysicsUncertainCast } from "./IAutoMoviePhysicsUncertainCast";

/** First contact along a linear cast, expressed as fractions of the cast. */
export type IAutoMoviePhysicsSweep =
  | IAutoMoviePhysicsClearCast
  | IAutoMoviePhysicsHit
  | IAutoMoviePhysicsUncertainCast;
