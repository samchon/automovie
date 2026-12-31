import type {
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieSceneCollision,
} from "@automovie/interface";
import type { AutoMoviePhysicsSurfaceGap } from "@automovie/physics";

import type { CollisionHitResolution } from "./CollisionHitResolution";
import type { IPersistentBodyProxy } from "./IPersistentBodyProxy";

/** Two proxies whose bounds meet, with what was last found about them. */
export interface IPersistentBroadphasePair {
  readonly key: string;
  readonly first: IPersistentBodyProxy;
  readonly second: IPersistentBodyProxy;
  dirty: boolean;
  hit: IAutoMovieSceneCollision.IFinding | null;
  unavailable: boolean;
  outcome: CollisionHitResolution | null;
  /**
   * The proof of physics that the surfaces of two rigid parts lie outside each other, kept
   * while it holds. Such a pair is clear.
   */
  proof: AutoMoviePhysicsSurfaceGap.IProof | null;
  /**
   * The reader of the two shapes, prepared by the first exact contact. It holds while both
   * proxies keep the `shapeBounds` named here, and depends on no pose.
   */
  reader?: {
    readonly a: IPersistentBodyProxy["shapeBounds"];
    readonly b: IPersistentBodyProxy["shapeBounds"];
    readonly read: IAutoMoviePreparePhysicalGeometry.IPairReader;
  };
}
