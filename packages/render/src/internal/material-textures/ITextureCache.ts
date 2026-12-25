import type * as THREE from "three";

import type { AutoMovieRenderTextureLoader } from "../../scene/material/AutoMovieRenderTextureLoader";
import type { ISharedTexture } from "./ISharedTexture";

/**
 * One shot's decoded texture assets, the binding wrappers issued over them and
 * their release state.
 */
export interface ITextureCache {
  /** The host-owned loader for assets no model carries. */
  readonly load: AutoMovieRenderTextureLoader;

  /** Longest edge the drawing renderer can store, or null when not stated. */
  readonly textureEdge: number | null;

  /** Each asset's one decode, registered before the host loader runs. */
  readonly pending: Map<string, Promise<THREE.Texture>>;

  /** Each decoded original, by asset id. */
  readonly sources: Map<string, THREE.Texture>;

  /** The copy in bytes of each original of half floats that an sRGB binding names, by asset id. */
  readonly bytes: Map<string, THREE.Texture>;

  /**
   * Where each primed asset id's pixels come from: carried base64 data, or null
   * for the host loader.
   */
  readonly origins: Map<string, string | null>;

  /** Every binding wrapper issued, in issue order. */
  readonly issued: THREE.Texture[];

  /**
   * Actual failed or indeterminate wrappers retained after public bookkeeping
   * closes.
   */
  readonly uncertainRetirements: Set<THREE.Texture>;

  /** Wrappers issued for shared bindings, by asset id. */
  readonly shared: Map<string, ISharedTexture[]>;

  /** Whether the cache refuses further work. */
  disposed: boolean;

  /**
   * One completion outcome, including a failure, shared by every close caller.
   */
  disposal: Promise<void> | undefined;
}
