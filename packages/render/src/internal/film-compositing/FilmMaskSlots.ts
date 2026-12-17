import type * as THREE from "three";

import type { IAutoMovieRenderFormationCycle } from "../../scene/formation/IAutoMovieRenderFormationCycle";

/** Concurrent mask bindings for one draw, numbered within each cycle and shader layout. */
export type FilmMaskSlots = Map<
  IAutoMovieRenderFormationCycle | null,
  Map<string, Map<THREE.Material, THREE.MeshNormalMaterial>>
>;
