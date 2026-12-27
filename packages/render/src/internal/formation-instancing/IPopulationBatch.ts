import type { IAutoMovieCompiledFormationLod } from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderFormationClipTake } from "../../scene/formation/IAutoMovieRenderFormationClipTake";
import type { IPopulationMember } from "./IPopulationMember";

/**
 * The members of one chunk that show one prototype, mirrored ones apart from the
 * others, with one mesh for each level of detail.
 */
export interface IPopulationBatch {
  /** Whether its meshes are mirrored in x, as an odd number of reversed axes asks. */
  readonly mirrored: boolean;

  /** A transparent or transmissive draw containing just one member. */
  readonly ordered: boolean;

  /** Which baked pose the visible member's local sort sphere describes. */
  sorted?: {
    sphere: THREE.Sphere;
    take: IAutoMovieRenderFormationClipTake;
    advance: number;
    turn: number;
  };

  /** Reach of the prototype at the largest scale of a member, metres. */
  readonly projectionRadius: number;

  /** Number of instances. */
  readonly count: number;

  /** Levels of detail of the prototype. */
  readonly lod: IAutoMovieCompiledFormationLod[];

  /** The mesh of each level, over the same members. */
  readonly tiers: Map<IAutoMovieCompiledFormationLod["tier"], THREE.InstancedMesh>;

  /** The members by instance, empty where no cue can move one. */
  readonly members: readonly IPopulationMember[];

  /** The level of the last update, for the deadband of the next, or null. */
  selected: IAutoMovieCompiledFormationLod["tier"] | null;

  /** Instances that a cue has taken out at the current time. */
  removed: number;
}
