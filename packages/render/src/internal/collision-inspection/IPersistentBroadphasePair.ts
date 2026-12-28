import type { IAutoMovieSceneCollision } from "@automovie/interface";
import type { AutoMoviePhysicsSurfaceGap } from "@automovie/physics";

import type { CollisionHitResolution } from "./CollisionHitResolution";
import type { IContactScope } from "./IContactScope";
import type { IPersistentBodyProxy } from "./IPersistentBodyProxy";

/** Two proxies whose bounds meet, with what was last found about them. */
export interface IPersistentBroadphasePair {
  readonly key: string;
  readonly first: IPersistentBodyProxy;
  readonly second: IPersistentBodyProxy;
  dirty: boolean;
  /** Active joint scopes and depths used to grade a cached surface witness. */
  scopes?: readonly IContactScope[];
  hit: IAutoMovieSceneCollision.IFinding | null;
  unavailable: boolean;
  outcome: CollisionHitResolution | null;
  /**
   * The proof of physics that the surfaces of two rigid parts lie outside each other, kept
   * while it holds. Such a pair is clear.
   */
  proof: AutoMoviePhysicsSurfaceGap.IProof | null;
}
