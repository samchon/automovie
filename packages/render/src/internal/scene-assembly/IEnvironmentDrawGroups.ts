import type * as THREE from "three";

import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";
import type { IAutoMovieRenderPreparedModel } from "../../scene/mesh/IAutoMovieRenderPreparedModel";
import type { IImageProxy } from "../image-proxy/IImageProxy";

/**
 * Prepared draw groups mounted from environment prototype instance sets and
 * repeated rigid placements, sharing one immutable {@link IAutoMovieRenderPreparedModel}
 * template per unique prototype/model object identity (#8760).
 */
export interface IEnvironmentDrawGroups {
  /** Root group holding all mounted set groups and occurrences. */
  readonly root: THREE.Group;

  /** Unique shared model templates prepared once per distinct model/publication identity. */
  readonly templates: readonly IAutoMovieRenderPreparedModel[];

  /** Mounted independent occurrences keyed by canonical authored path. */
  readonly occurrences: ReadonlyMap<
    string,
    IEnvironmentDrawGroups.IOccurrence
  >;

  /** Parent set groups keyed by canonical set path. */
  readonly sets: ReadonlyMap<string, THREE.Group>;

  /** Cost-bounded image proxies prepared for occurrences in this group. */
  readonly proxies: readonly IImageProxy[];

  /** Release every occurrence and every shared template cleanly. */
  dispose(): void;
}

export namespace IEnvironmentDrawGroups {
  /** One independently mutable occurrence mounted from a shared template. */
  export interface IOccurrence {
    /** Canonical authored path (`set.path` + occurrence/slot id). */
    readonly path: string;
    /** Set-local prototype id or placement model id. */
    readonly prototypeId: string;
    /** Stable slot or placement id. */
    readonly slotId: string;
    /** Mounted occurrence group carrying its local transform under the set frame. */
    readonly group: THREE.Group;
    /** Shared immutable template backing this occurrence. */
    readonly template: IAutoMovieRenderPreparedModel;
    /** Independent posed/mutable model instance sharing template buffers. */
    readonly instance: IAutoMovieRenderModelInstance;
    /** Optional resolved palette swatch id or tint hex preserved on this occurrence. */
    readonly palette?: string;
    /** Update this occurrence's local transform without mutating siblings. */
    setLocalTransform(transform: {
      readonly position: { readonly x: number; readonly y: number; readonly z: number };
      readonly rotation: {
        readonly x: number;
        readonly y: number;
        readonly z: number;
        readonly w: number;
      };
      readonly scale?: { readonly x: number; readonly y: number; readonly z: number };
    }): void;
  }
}
