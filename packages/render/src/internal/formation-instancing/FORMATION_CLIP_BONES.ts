import type { IAutoMovieRenderFormationClip } from "../../scene/formation/IAutoMovieRenderFormationClip";
import type { IFormationClipBone } from "./IFormationClipBone";

/** Bone segments recorded for each baked formation clip, for pose guide passes. */
export const FORMATION_CLIP_BONES: WeakMap<
  IAutoMovieRenderFormationClip,
  readonly IFormationClipBone[]
> = new WeakMap();
