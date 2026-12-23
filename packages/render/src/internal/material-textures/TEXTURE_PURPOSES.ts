import type { AutoMovieBuiltinTexturePurpose } from "@automovie/interface";
import type * as THREE from "three";

/** What a texture is for that an effect made and put in a material's own slot. */
export const TEXTURE_PURPOSES: WeakMap<
  THREE.Texture,
  AutoMovieBuiltinTexturePurpose
> = new WeakMap();
