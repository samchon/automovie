import type { IAutoMoviePopulationChunk } from "@automovie/interface";
import type * as THREE from "three";

import type { IPopulationBatch } from "./IPopulationBatch";

/** One compiled range of slots with its batches and its reach for culling. */
export interface IPopulationChunk {
  /** The range, its bounds and its centroid at rest. */
  readonly runtime: IAutoMoviePopulationChunk;

  /** Centre of the current arrangement in the group, metres. */
  readonly center: THREE.Vector3;

  /** Reach of the places at rest from that centre, metres. */
  readonly restRadius: number;

  /** Reach in metres beyond a member's root, including baked motion. */
  readonly padding: number;

  /** Greatest scale of a member on an axis, with the rounding of its matrix. */
  readonly memberScale: number;

  /** Reach of the current arrangement, without sparse offsets and models. */
  radius: number;

  /** Greatest distance of a member that a cue of its own moves. */
  exceptionRadius: number;

  /** One batch for each prototype and handedness that a member has. */
  readonly batches: readonly IPopulationBatch[];
}
