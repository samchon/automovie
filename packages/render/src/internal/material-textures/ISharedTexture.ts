import type { IAutoMovieTextureReference } from "@automovie/interface";
import type * as THREE from "three";

/** The wrapper that every equal binding of one asset shares. */
export interface ISharedTexture {
  /** The binding that the wrapper was issued for, copied at that time. */
  readonly binding: IAutoMovieTextureReference;

  readonly texture: THREE.Texture;
}
