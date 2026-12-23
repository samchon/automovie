import type { IAutoMovieTransform } from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderFormationViewerStats } from "./IAutoMovieRenderFormationViewerStats";

/** Built instance runtime consumed by a viewer host. */
export interface IAutoMovieRenderFormationViewerObject {
  /** Add this group to the current scene. */
  object: THREE.Group;

  /** Current LOD and culling summary. */
  stats: IAutoMovieRenderFormationViewerStats;

  /**
   * Detach this formation and release its instance, tier, shadow and gait
   * resources once. Promoted hero objects remain host-owned. A disposed
   * formation cannot be updated; construct another runtime to reuse inputs.
   */
  dispose(): void;

  /** Recompute chunk visibility for the current camera. */
  update(
    camera: THREE.PerspectiveCamera,
    viewportHeight: number,
    time?: number,
    /** Source node/object-motion TRS captured before formation writes. */
    heroSources?: ReadonlyMap<string, IAutoMovieTransform>,
  ): void;
}
